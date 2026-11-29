import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { googleFacts, makeGooglePlayClient, makePushVerifier, noticeToken } from "./google.ts";

const START = 1_800_000_000_000;
const DAY = 24 * 60 * 60 * 1000;
const PACKAGE = "io.github.wozacosta.majordome";
const PRODUCT = "io.github.wozacosta.majordome.server.monthly";
const ours = { productId: PRODUCT, allowTest: false };

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const encodeJson = (value: unknown) => base64Url(new TextEncoder().encode(JSON.stringify(value)));

const purchase = (change: Record<string, unknown> = {}, item: Record<string, unknown> = {}) => ({
  kind: "androidpublisher#subscriptionPurchaseV2",
  subscriptionState: "SUBSCRIPTION_STATE_ACTIVE",
  acknowledgementState: "ACKNOWLEDGEMENT_STATE_PENDING",
  externalAccountIdentifiers: {
    obfuscatedExternalAccountId: "0C0FFEE0-0000-4000-8000-000000000001",
  },
  lineItems: [
    {
      productId: PRODUCT,
      expiryTime: new Date(START + 7 * DAY).toISOString(),
      autoRenewingPlan: { autoRenewEnabled: true },
      offerDetails: { basePlanId: "monthly", offerId: "free-week" },
      ...item,
    },
  ],
  ...change,
});

afterEach(() => vi.unstubAllGlobals());

describe("Google Play's answer", () => {
  it("reads a running purchase as this service's facts", () => {
    expect(googleFacts(purchase(), "play-token-1", ours, START)).toEqual({
      source: "google",
      appToken: "0c0ffee0-0000-4000-8000-000000000001",
      customerId: null,
      subscriptionId: "play-token-1",
      state: "active",
      periodEnd: START + 7 * DAY,
      cancels: false,
      acknowledged: false,
    });
  });

  it("reads grace, hold, pause, expiry, pending and cancelled", () => {
    const state = (subscriptionState: string, at = START) =>
      googleFacts(purchase({ subscriptionState }), "t", ours, at)?.state;
    expect(state("SUBSCRIPTION_STATE_IN_GRACE_PERIOD")).toBe("past_due");
    for (const ended of ["ON_HOLD", "PAUSED", "EXPIRED", "PENDING_PURCHASE_CANCELED", "NEW"]) {
      expect(state(`SUBSCRIPTION_STATE_${ended}`)).toBe("ended");
    }
    expect(state("SUBSCRIPTION_STATE_PENDING")).toBe("none");
    // Cancelled: it runs to the end of what was paid.
    expect(state("SUBSCRIPTION_STATE_CANCELED")).toBe("active");
    expect(state("SUBSCRIPTION_STATE_CANCELED", START + 8 * DAY)).toBe("ended");
    expect(
      googleFacts(
        purchase({}, { autoRenewingPlan: { autoRenewEnabled: false } }),
        "t",
        ours,
        START,
      ),
    ).toMatchObject({ state: "active", cancels: true });
  });

  it("reads the acknowledgement and the purchase it replaces", () => {
    expect(
      googleFacts(
        purchase({
          acknowledgementState: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",
          linkedPurchaseToken: "play-token-0",
        }),
        "t",
        ours,
        START,
      ),
    ).toMatchObject({ acknowledged: true, replaces: "play-token-0" });
  });

  it("reads nothing from another product, a purchase with no account, or an unwanted test", () => {
    expect(googleFacts(purchase({}, { productId: "other" }), "t", ours, START)).toBeNull();
    expect(googleFacts(purchase({ externalAccountIdentifiers: {} }), "t", ours, START)).toBeNull();
    const test = purchase({ testPurchase: {} });
    expect(googleFacts(test, "t", ours, START)).toBeNull();
    expect(googleFacts(test, "t", { ...ours, allowTest: true }, START)).toMatchObject({
      state: "active",
    });
  });
});

describe("Google Play's API", () => {
  const client = async (answer: (url: string) => Response) => {
    const pair = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
    const asked: Array<{ method: string; url: string; body: unknown }> = [];
    const fetch = async (url: string, init?: RequestInit) => {
      if (url === "https://oauth2.googleapis.com/token") {
        return Response.json({ access_token: "ya29.test", expires_in: 3600 });
      }
      expect(new Headers(init?.headers).get("authorization")).toBe("Bearer ya29.test");
      asked.push({
        method: init?.method ?? "GET",
        url,
        body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
      });
      return answer(url);
    };
    return {
      asked,
      play: makeGooglePlayClient({
        serviceAccount: {
          project_id: "majordome",
          client_email: "broker@majordome.iam.gserviceaccount.com",
          private_key: btoa(String.fromCharCode(...pkcs8)),
        },
        packageName: PACKAGE,
        ...ours,
        now: () => START,
        fetch,
      }),
    };
  };
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases`;

  it("asks about a token, and answers null when Google knows none", async () => {
    const { asked, play } = await client((url) =>
      url.endsWith("/tokens/play-token-1")
        ? Response.json(purchase())
        : Response.json({ error: { code: 400 } }, { status: 400 }),
    );
    expect(await play.subscription("play-token-1")).toMatchObject({ state: "active" });
    expect(await play.subscription("play-token-2")).toBeNull();
    expect(await play.subscription("not a token/../x")).toBeNull();
    expect(asked.map((entry) => entry.url)).toEqual([
      `${base}/subscriptionsv2/tokens/play-token-1`,
      `${base}/subscriptionsv2/tokens/play-token-2`,
    ]);
  });

  it("reports any other refusal instead of reading it as no purchase", async () => {
    const { play } = await client(() => Response.json({}, { status: 401 }));
    await expect(play.subscription("play-token-1")).rejects.toMatchObject({ status: 401 });
  });

  it("acknowledges, stops payments and refunds with the calls Google documents", async () => {
    const { asked, play } = await client(() => new Response("{}"));
    await play.acknowledge("play-token-1");
    await play.cancel("play-token-1");
    await play.refund("play-token-1");
    expect(asked).toEqual([
      {
        method: "POST",
        url: `${base}/subscriptions/${PRODUCT}/tokens/play-token-1:acknowledge`,
        body: {},
      },
      {
        method: "POST",
        url: `${base}/subscriptionsv2/tokens/play-token-1:cancel`,
        body: { cancellationContext: { cancellationType: "DEVELOPER_REQUESTED_STOP_PAYMENTS" } },
      },
      {
        method: "POST",
        url: `${base}/subscriptionsv2/tokens/play-token-1:revoke`,
        body: { revocationContext: { fullRefund: {} } },
      },
    ]);
  });
});

describe("Google Play's notices", () => {
  const push = (notification: unknown) => ({
    message: { data: btoa(JSON.stringify(notification)), messageId: "1", attributes: {} },
    subscription: "projects/majordome/subscriptions/play-notices",
  });

  it("takes only the purchase token, for this app's subscriptions", () => {
    const subscription = { version: "1.0", notificationType: 4, purchaseToken: "play-token-1" };
    expect(
      noticeToken(push({ packageName: PACKAGE, subscriptionNotification: subscription }), PACKAGE),
    ).toBe("play-token-1");
    expect(
      noticeToken(
        push({
          packageName: PACKAGE,
          voidedPurchaseNotification: {
            purchaseToken: "play-token-1",
            productType: 1,
            refundType: 1,
          },
        }),
        PACKAGE,
      ),
    ).toBe("play-token-1");
    expect(
      noticeToken(
        push({ packageName: "com.example.other", subscriptionNotification: subscription }),
        PACKAGE,
      ),
    ).toBeNull();
    expect(
      noticeToken(push({ packageName: PACKAGE, testNotification: { version: "1.0" } }), PACKAGE),
    ).toBeNull();
    expect(noticeToken({ message: { data: "!!" } }, PACKAGE)).toBeNull();
    expect(noticeToken(null, PACKAGE)).toBeNull();
  });
});

describe("who sent a notice", () => {
  const AUDIENCE = "https://broker.majord.link/v1/billing/google/notice";
  const SENDER = "play-notices@majordome.iam.gserviceaccount.com";

  const signer = async () => {
    const pair = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
    const fetched: Array<string> = [];
    const verify = makePushVerifier({
      email: SENDER,
      now: () => START,
      fetch: async (url) => {
        fetched.push(url);
        return Response.json({ keys: [{ ...jwk, kid: "key-1", alg: "RS256", use: "sig" }] });
      },
    });
    const sign = async (claims: Record<string, unknown> = {}, kid = "key-1") => {
      const unsigned = `${encodeJson({ alg: "RS256", kid, typ: "JWT" })}.${encodeJson({
        iss: "https://accounts.google.com",
        aud: AUDIENCE,
        email: SENDER,
        email_verified: true,
        iat: START / 1000 - 60,
        exp: START / 1000 + 3540,
        ...claims,
      })}`;
      const signature = await crypto.subtle.sign(
        "RSASSA-PKCS1-v1_5",
        pair.privateKey,
        new TextEncoder().encode(unsigned),
      );
      return `Bearer ${unsigned}.${base64Url(new Uint8Array(signature))}`;
    };
    return { verify, sign, fetched };
  };

  it("accepts Google's token for the push account and this address, fetching the keys once", async () => {
    const { verify, sign, fetched } = await signer();
    expect(await verify(await sign(), AUDIENCE)).toBe(true);
    expect(await verify(await sign({ iss: "accounts.google.com" }), AUDIENCE)).toBe(true);
    expect(fetched).toEqual(["https://www.googleapis.com/oauth2/v3/certs"]);
  });

  it("refuses no token, another sender, another address, an old token or a forged one", async () => {
    const { verify, sign } = await signer();
    const genuine = await sign();
    // A character in the middle of the signature: the last one carries padding bits only.
    const at = genuine.length - 20;
    const forged = `${genuine.slice(0, at)}${genuine[at] === "A" ? "B" : "A"}${genuine.slice(at + 1)}`;
    for (const authorization of [
      null,
      "Bearer nonsense",
      await sign({ email: "someone@example.com" }),
      await sign({ email_verified: false }),
      await sign({ aud: "https://example.com" }),
      await sign({ iss: "https://evil.example" }),
      await sign({ exp: START / 1000 - 1 }),
      await sign({}, "key-unknown"),
      forged,
    ]) {
      expect(await verify(authorization, AUDIENCE)).toBe(false);
    }
  });
});
