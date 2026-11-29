import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("expo", () => ({ requireOptionalNativeModule: () => null }));
vi.mock("expo-linking", () => ({ createURL: (path: string) => `majordome://${path}` }));
vi.mock("expo-web-browser", () => ({}));

import {
  loopbackCallbackUrl,
  loopbackReturn,
  signInCatchingReturn,
  untilDelivered,
} from "./signInReturn";

const chatGpt = (redirect: string) =>
  `https://auth.openai.com/api/accounts/authorize?response_type=code&redirect_uri=${encodeURIComponent(redirect)}&state=abc`;

describe("loopbackReturn", () => {
  it("finds the address on the device a ChatGPT sign-in ends on", () => {
    const target = loopbackReturn(chatGpt("http://127.0.0.1:42321/auth/callback"));
    expect(target).toEqual({ port: 42321, path: "/auth/callback" });
    expect(loopbackCallbackUrl(target!, "/auth/callback?code=x&state=abc")).toBe(
      "http://127.0.0.1:42321/auth/callback?code=x&state=abc",
    );
  });

  it("leaves every other sign-in to the browser", () => {
    expect(loopbackReturn(chatGpt("https://example.com/auth/callback"))).toBeNull();
    expect(loopbackReturn(chatGpt("http://127.0.0.1:80/auth/callback"))).toBeNull();
    expect(loopbackReturn("https://accounts.google.com/o/oauth2/auth?client_id=x")).toBeNull();
    expect(loopbackReturn("not an address")).toBeNull();
  });

  it("says so when this build cannot listen", async () => {
    expect(await signInCatchingReturn("https://x", { port: 42321, path: "/" })).toBeUndefined();
  });
});

describe("untilDelivered", () => {
  const pause = () => Promise.resolve();

  it("sends again when the first try was lost to a reconnect", async () => {
    const results = [{ _tag: "Failure" }, { _tag: "Failure" }, { _tag: "Success" }];
    const send = vi.fn(async () => results.shift()!);
    expect(await untilDelivered(send, pause)).toEqual({ _tag: "Success" });
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("sends once when the computer answers", async () => {
    const send = vi.fn(async () => ({ _tag: "Success" }));
    await untilDelivered(send, pause);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("gives the last failure when the computer never answers", async () => {
    const send = vi.fn(async () => ({ _tag: "Failure" }));
    expect(await untilDelivered(send, pause, 3)).toEqual({ _tag: "Failure" });
    expect(send).toHaveBeenCalledTimes(3);
  });
});
