/** Calling Google's APIs as a service account, shared by notifications and Google Play. */

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface ServiceAccount {
  readonly project_id: string;
  readonly client_email: string;
  readonly private_key: string;
}

export const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

export const encodeJson = (value: unknown) =>
  base64Url(new TextEncoder().encode(JSON.stringify(value)));

export const pemBytes = (pem: string) =>
  Uint8Array.from(atob(pem.replaceAll(/-----[^-]+-----|\s/gu, "")), (char) => char.charCodeAt(0));

/** The parts of a service account's key file this needs; null when the text is not one. */
export function readServiceAccount(json: string | undefined): ServiceAccount | null {
  try {
    const account = JSON.parse(json ?? "") as Partial<ServiceAccount> | null;
    return typeof account?.project_id === "string" &&
      typeof account.client_email === "string" &&
      typeof account.private_key === "string"
      ? {
          project_id: account.project_id,
          client_email: account.client_email,
          private_key: account.private_key,
        }
      : null;
  } catch {
    return null;
  }
}

/** An access token for one scope, kept until five minutes before Google says it ends. */
export function makeAccessToken(config: {
  readonly serviceAccount: ServiceAccount;
  readonly scope: string;
  readonly now: () => number;
  readonly fetch: Fetch;
  /** The error thrown when Google gives no token. */
  readonly refused: (status: number) => Error;
}): () => Promise<string> {
  const { serviceAccount } = config;
  let cached: { readonly token: string; readonly until: number } | null = null;
  return async () => {
    const now = config.now();
    if (cached !== null && now < cached.until) return cached.token;
    const key = await crypto.subtle.importKey(
      "pkcs8",
      pemBytes(serviceAccount.private_key),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const issuedAt = Math.floor(now / 1000);
    const unsigned = `${encodeJson({ alg: "RS256", typ: "JWT" })}.${encodeJson({
      iss: serviceAccount.client_email,
      scope: config.scope,
      aud: "https://oauth2.googleapis.com/token",
      iat: issuedAt,
      exp: issuedAt + 3600,
    })}`;
    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      key,
      new TextEncoder().encode(unsigned),
    );
    const response = await config.fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${unsigned}.${base64Url(new Uint8Array(signature))}`,
      }).toString(),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await response.json().catch(() => null)) as {
      access_token?: unknown;
      expires_in?: unknown;
    } | null;
    if (!response.ok || typeof body?.access_token !== "string") {
      throw config.refused(response.status);
    }
    const lifetime = typeof body.expires_in === "number" ? body.expires_in : 3600;
    cached = { token: body.access_token, until: now + (lifetime - 300) * 1000 };
    return cached.token;
  };
}
