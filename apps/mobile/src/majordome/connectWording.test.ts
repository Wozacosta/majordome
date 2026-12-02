import { describe, expect, it } from "vite-plus/test";

import {
  accountConnectErrorForOwner,
  accountSignInStep,
  computersAddedSince,
  computerSteps,
  connectErrorForOwner,
  welcomeAccountRow,
} from "./connectWording";

describe("connectErrorForOwner", () => {
  it.each([
    ["That pairing code is unknown, expired, or already used.", /press “Show the code” again/],
    ["That is not a one-time pairing code.", /press “Show the code” again/],
    [
      "Failed to fetch remote environment endpoint https://x.majord.link/api/auth (TypeError: Network request failed).",
      /didn't answer at that address/,
    ],
    ["Remote environment endpoint https://x/api timed out after 10000ms.", /didn't answer/],
    [
      "Your computer took too long to answer at http://10.9.9.9:1/.well-known/t3/environment. Check that it is on and that Majordome is open on it.",
      /^Your computer didn't answer at that address/,
    ],
    [
      "Your computer didn't answer at http://10.9.9.9:1/.well-known/t3/environment. Check that it is on and that Majordome is open on it.",
      /^Your computer didn't answer at that address/,
    ],
  ])("says what to do about %j", (message, expected) => {
    expect(connectErrorForOwner(message)).toMatch(expected);
  });

  it("shows an answer it does not recognise as it came", () => {
    const message = "That address reaches Studio, a different machine.";
    expect(connectErrorForOwner(message)).toBe(message);
  });
});

describe("accountConnectErrorForOwner", () => {
  it.each([
    ["Remote environment endpoint https://x/api timed out after 10000ms.", /^Studio didn't answer/],
    ["That pairing code is unknown, expired, or already used.", /Press Connect again/],
    ["That address reaches Den, a different machine.", /^That address reaches Den/],
  ])("names the computer and never asks for an address or a code: %j", (message, expected) => {
    const said = accountConnectErrorForOwner(message, "Studio");
    expect(said).toMatch(expected);
    expect(said).not.toMatch(/Show the code|the address is the one/);
  });
});

describe("welcomeAccountRow", () => {
  it("asks only someone signed out to sign in", () => {
    expect(welcomeAccountRow({ signedIn: false, email: null, computers: [] }).title).toBe(
      "Sign in",
    );
    for (const computers of [[], ["Studio"], ["Studio", "Den"]]) {
      const row = welcomeAccountRow({ signedIn: true, email: "ada@example.com", computers });
      expect(row.title).not.toMatch(/sign in/i);
      expect(row.detail).toBe("Signed in as ada@example.com");
    }
  });

  it("offers the computer the account lists, and stays quiet when it lists none", () => {
    const signedIn = { signedIn: true, email: null };
    expect(welcomeAccountRow({ ...signedIn, computers: [] })).toEqual({
      title: "Your account",
      detail: "Signed in",
      main: false,
    });
    expect(welcomeAccountRow({ ...signedIn, computers: ["Studio"] })).toMatchObject({
      title: "Connect to Studio",
      main: true,
    });
    expect(welcomeAccountRow({ ...signedIn, computers: ["Studio", "Den"] }).title).toBe(
      "Connect your computers",
    );
  });
});

describe("accountSignInStep", () => {
  it("names the account to sign in with", () => {
    expect(accountSignInStep("ada@example.com")).toBe(
      "Sign in as ada@example.com, then follow what it says.",
    );
  });

  it.each([null, "x7k2@privaterelay.appleid.com"])("does not show %j", (email) => {
    expect(accountSignInStep(email)).toBe(
      "Sign in with this same account, then follow what it says.",
    );
  });
});

describe("computerSteps", () => {
  it("ends on the computer's code for someone not signed in", () => {
    const steps = computerSteps(null);
    expect(steps.byAccount).toBe(false);
    expect(steps.last).toMatch(/Show the code/);
  });

  it("ends on a sign-in with the same account for someone signed in", () => {
    const steps = computerSteps({ email: "ana@example.com" });
    expect(steps.byAccount).toBe(true);
    expect(steps.last).toBe(
      "In its Settings, open Your account. Sign in as ana@example.com, then follow what it says.",
    );
  });
});

describe("computersAddedSince", () => {
  it("is false while the account lists only what it did, such as its server", () => {
    expect(computersAddedSince(["server"], [{ environmentId: "server" }])).toBe(false);
    expect(computersAddedSince([], [])).toBe(false);
  });

  it("is true once a computer joins the account", () => {
    expect(
      computersAddedSince(["server"], [{ environmentId: "server" }, { environmentId: "mac" }]),
    ).toBe(true);
  });
});
