import { requireOptionalNativeModule } from "expo";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

/** The route a sign-in's last page sends the browser to. It only closes the browser. */
export const SIGN_IN_DONE_ROUTE = "sign-in-done";

export interface LoopbackReturn {
  readonly port: number;
  readonly path: string;
}

/**
 * Where a sign-in ends, when that is an address of the device itself: ChatGPT returns to
 * 127.0.0.1, which on a phone nothing answers unless the app does.
 */
export function loopbackReturn(authorizationUrl: string): LoopbackReturn | null {
  try {
    const redirect = new URL(new URL(authorizationUrl).searchParams.get("redirect_uri") ?? "");
    const port = Number(redirect.port);
    return redirect.protocol === "http:" &&
      redirect.hostname === "127.0.0.1" &&
      Number.isInteger(port) &&
      port >= 1024 &&
      port <= 65_535
      ? { port, path: redirect.pathname }
      : null;
  } catch {
    return null;
  }
}

/** The address the sign-in ended on, from what the phone's listener was asked for. */
export const loopbackCallbackUrl = (target: LoopbackReturn, requested: string): string =>
  `http://127.0.0.1:${target.port}${requested}`;

const Loopback = requireOptionalNativeModule<{
  start(port: number, path: string, location: string): Promise<void>;
  waitForRequest(): Promise<string | null>;
  stop(): void;
}>("MajordomeLoopback");

/**
 * Opens a sign-in inside the app and answers its last page here. Gives the address it ended on,
 * null when the owner closed the page first, and undefined when this build cannot listen, so the
 * caller opens the browser instead.
 */
export async function signInCatchingReturn(
  authorizationUrl: string,
  target: LoopbackReturn,
): Promise<string | null | undefined> {
  if (Loopback === null) return undefined;
  const done = Linking.createURL(SIGN_IN_DONE_ROUTE);
  // A port already in use leaves the browser nowhere to return to.
  const listening = await Loopback.start(target.port, target.path, done).then(
    () => true,
    () => false,
  );
  if (!listening) return undefined;
  await WebBrowser.openAuthSessionAsync(authorizationUrl, done).catch(() => null);
  // The listener answers before the browser closes, and stopping keeps what it answered.
  const requested = Loopback.waitForRequest();
  Loopback.stop();
  const answered = await requested;
  return answered === null ? null : loopbackCallbackUrl(target, answered);
}

/**
 * Sends again until the computer answers. Android drops the connection while the browser is in
 * front, and what is sent in the second it comes back is lost with no error.
 */
export async function untilDelivered<R extends { readonly _tag: string }>(
  send: () => Promise<R>,
  pause: () => Promise<unknown> = () => new Promise((resolve) => setTimeout(resolve, 1_500)),
  attempts = 6,
): Promise<R> {
  let result = await send();
  for (let attempt = 1; attempt < attempts && result._tag !== "Success"; attempt++) {
    await pause();
    result = await send();
  }
  return result;
}
