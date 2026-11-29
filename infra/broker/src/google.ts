import type { GoogleClient, GoogleFacts, PaidState } from "./billing.ts";
import { type Fetch, makeAccessToken, type ServiceAccount } from "./googleAuth.ts";
import { HostError } from "./hosting.ts";

/**
 * Google Play's Developer API, asked how a subscription stands. A purchase token from the phone
 * or a notice is only ever used to ask Google; what they say about the purchase is not read.
 */

const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";
const CERTS = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
const KEYS_MS = 60 * 60 * 1000;
const KEYS_RETRY_MS = 5 * 60 * 1000;
// Opaque to us; this keeps a token from walking out of its place in the address.
const TOKEN = /^[\w.:-]{1,1024}$/u;

const STATES: Readonly<Record<string, PaidState>> = {
  SUBSCRIPTION_STATE_ACTIVE: "active",
  SUBSCRIPTION_STATE_IN_GRACE_PERIOD: "past_due",
  SUBSCRIPTION_STATE_PENDING: "none",
};

interface PurchaseV2 {
  readonly subscriptionState?: string;
  readonly acknowledgementState?: string;
  readonly linkedPurchaseToken?: string;
  readonly testPurchase?: object;
  readonly externalAccountIdentifiers?: { readonly obfuscatedExternalAccountId?: string };
  readonly lineItems?: ReadonlyArray<{
    readonly productId?: string;
    readonly expiryTime?: string;
    readonly autoRenewingPlan?: { readonly autoRenewEnabled?: boolean };
  }>;
}

/** Google's answer about a purchase, in this service's words; null when it is not ours. */
export function googleFacts(
  purchase: PurchaseV2,
  purchaseToken: string,
  expected: { readonly productId: string; readonly allowTest: boolean },
  now: number,
): GoogleFacts | null {
  const item = purchase.lineItems?.find((line) => line.productId === expected.productId);
  const appToken = purchase.externalAccountIdentifiers?.obfuscatedExternalAccountId;
  if (item === undefined || typeof appToken !== "string") return null;
  if (purchase.testPurchase !== undefined && !expected.allowTest) return null;
  const expires = Date.parse(item.expiryTime ?? "");
  const periodEnd = Number.isNaN(expires) ? null : expires;
  // Cancelled means it will not renew: it still runs to the end of what was paid.
  const state =
    purchase.subscriptionState === "SUBSCRIPTION_STATE_CANCELED"
      ? periodEnd !== null && periodEnd > now
        ? "active"
        : "ended"
      : (STATES[purchase.subscriptionState ?? ""] ?? "ended");
  return {
    source: "google",
    appToken: appToken.toLowerCase(),
    customerId: null,
    subscriptionId: purchaseToken,
    state,
    periodEnd,
    cancels:
      purchase.subscriptionState === "SUBSCRIPTION_STATE_CANCELED" ||
      item.autoRenewingPlan?.autoRenewEnabled === false,
    acknowledged: purchase.acknowledgementState === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",
    ...(typeof purchase.linkedPurchaseToken === "string"
      ? { replaces: purchase.linkedPurchaseToken }
      : {}),
  };
}

export function makeGooglePlayClient(config: {
  /** A service account invited to the Play Console with "View financial data" and "Manage orders". */
  readonly serviceAccount: ServiceAccount;
  readonly packageName: string;
  readonly productId: string;
  /** Purchases by license testers count too: for the testing tracks and Google's review. */
  readonly allowTest: boolean;
  readonly now: () => number;
  readonly fetch?: Fetch;
}): GoogleClient {
  const send: Fetch = config.fetch ?? ((input, init) => fetch(input, init));
  const accessToken = makeAccessToken({
    serviceAccount: config.serviceAccount,
    scope: "https://www.googleapis.com/auth/androidpublisher",
    now: config.now,
    fetch: send,
    refused: (status) => new HostError(status, "Google gave no access token."),
  });
  const purchases = `${API}/${config.packageName}/purchases`;
  const call = async (path: string, body?: unknown) =>
    send(`${purchases}/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        authorization: `Bearer ${await accessToken()}`,
        "content-type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(20_000),
    });
  const post = async (path: string, body: unknown) => {
    const response = await call(path, body);
    if (!response.ok) {
      throw new HostError(response.status, `Google Play answered ${response.status}.`);
    }
  };
  const token = (purchaseToken: string) => {
    if (!TOKEN.test(purchaseToken)) throw new HostError(400, "Not a purchase token.");
    return purchaseToken;
  };

  return {
    subscription: async (purchaseToken) => {
      if (!TOKEN.test(purchaseToken)) return null;
      const response = await call(`subscriptionsv2/tokens/${purchaseToken}`);
      // Google answers 400 for a token it never issued, 404 or 410 for one it no longer has.
      if (response.status === 400 || response.status === 404 || response.status === 410) {
        return null;
      }
      if (!response.ok) {
        throw new HostError(response.status, `Google Play answered ${response.status}.`);
      }
      return googleFacts(
        (await response.json()) as PurchaseV2,
        purchaseToken,
        config,
        config.now(),
      );
    },
    acknowledge: (purchaseToken) =>
      post(`subscriptions/${config.productId}/tokens/${token(purchaseToken)}:acknowledge`, {}),
    cancel: (purchaseToken) =>
      post(`subscriptionsv2/tokens/${token(purchaseToken)}:cancel`, {
        cancellationContext: { cancellationType: "DEVELOPER_REQUESTED_STOP_PAYMENTS" },
      }),
    refund: (purchaseToken) =>
      post(`subscriptionsv2/tokens/${token(purchaseToken)}:revoke`, {
        revocationContext: { fullRefund: {} },
      }),
  };
}

const parse = (text: string): Record<string, unknown> => {
  const parsed: unknown = JSON.parse(text);
  return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
};

const decodeBase64 = (text: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(text), (char) => char.charCodeAt(0)));

const decodeBase64Url = (text: string) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (char) =>
    char.charCodeAt(0),
  );

/**
 * The purchase a Pub/Sub push from Google Play is about: a subscription that changed, or one
 * that was refunded. Null for anything else, a test notice included.
 */
export function noticeToken(body: unknown, packageName: string): string | null {
  try {
    const data = (body as { message?: { data?: unknown } } | null)?.message?.data;
    if (typeof data !== "string") return null;
    const notice = parse(decodeBase64(data)) as {
      packageName?: unknown;
      subscriptionNotification?: { purchaseToken?: unknown };
      voidedPurchaseNotification?: { purchaseToken?: unknown; productType?: unknown };
    };
    if (notice.packageName !== packageName) return null;
    const voided = notice.voidedPurchaseNotification;
    const token =
      notice.subscriptionNotification?.purchaseToken ??
      (voided?.productType === 1 ? voided.purchaseToken : undefined);
    return typeof token === "string" && TOKEN.test(token) ? token : null;
  } catch {
    return null;
  }
}

/**
 * Checks the token Pub/Sub signs each push with: Google's, for the push subscription's own
 * service account, made for this address. Anyone can send a notice, which only makes the
 * Worker ask Google again; this keeps strangers from making it ask.
 */
export function makePushVerifier(config: {
  /** The service account the push subscription authenticates as. */
  readonly email: string;
  readonly now: () => number;
  readonly fetch?: Fetch;
}): (authorization: string | null, audience: string) => Promise<boolean> {
  const send: Fetch = config.fetch ?? ((input, init) => fetch(input, init));
  let keys: { readonly at: number; readonly byId: ReadonlyMap<string, JsonWebKey> } | null = null;
  const keyFor = async (kid: string) => {
    const now = config.now();
    const age = keys === null ? Number.POSITIVE_INFINITY : now - keys.at;
    // Google rotates its keys: one not seen yet is looked for again, at most every few minutes.
    if (age > KEYS_MS || (keys?.byId.has(kid) !== true && age > KEYS_RETRY_MS)) {
      const response = await send(CERTS, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) return null;
      const body = (await response.json()) as {
        keys?: ReadonlyArray<JsonWebKey & { kid?: string }>;
      };
      keys = {
        at: now,
        byId: new Map((body.keys ?? []).flatMap((key) => (key.kid ? [[key.kid, key]] : []))),
      };
    }
    const jwk = keys?.byId.get(kid);
    return jwk === undefined
      ? null
      : crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, [
          "verify",
        ]);
  };

  return async (authorization, audience) => {
    try {
      const jwt = /^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/u.exec(authorization ?? "");
      if (jwt === null) return false;
      const [, head = "", body = "", signature = ""] = jwt;
      const header = parse(new TextDecoder().decode(decodeBase64Url(head)));
      const claims = parse(new TextDecoder().decode(decodeBase64Url(body)));
      if (header.alg !== "RS256" || typeof header.kid !== "string") return false;
      const now = config.now() / 1000;
      if (
        !ISSUERS.has(String(claims.iss)) ||
        claims.aud !== audience ||
        claims.email !== config.email ||
        claims.email_verified !== true ||
        typeof claims.exp !== "number" ||
        claims.exp <= now
      ) {
        return false;
      }
      const key = await keyFor(header.kid);
      return (
        key !== null &&
        (await crypto.subtle.verify(
          "RSASSA-PKCS1-v1_5",
          key,
          decodeBase64Url(signature),
          new TextEncoder().encode(`${head}.${body}`),
        ))
      );
    } catch {
      return false;
    }
  };
}
