import {
  mapRemoteDpopEnvironmentError,
  mapRemoteEnvironmentError,
} from "@t3tools/client-runtime/connection";
import { EnvironmentAuthInvalidError } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  type ComputerConnection,
  type ComputerState,
  computerState,
  computerStateText,
  pairingCodeRefused,
} from "./connectionState";

const connection = (over: Partial<ComputerConnection>): ComputerConnection => ({
  enabled: true,
  phase: "reconnecting",
  network: "online",
  failure: null,
  ...over,
});

describe("computerState", () => {
  it.each<[string, Partial<ComputerConnection>, ComputerState | null]>([
    ["connected", { phase: "connected" }, null],
    ["switched off, whatever else", { enabled: false, phase: "connected" }, "switchedOff"],
    ["first attempt", { phase: "connecting" }, "connecting"],
    ["retrying with no failure yet", { phase: "reconnecting" }, "connecting"],
    ["the phone has no network", { network: "offline" }, "phoneOffline"],
    ["upstream's offline phase", { phase: "offline", network: "unknown" }, "phoneOffline"],
    [
      "offline wins over an old failure",
      { network: "offline", failure: { reason: "authentication" } },
      "phoneOffline",
    ],
    ["nobody answered", { failure: { reason: "timeout" } }, "unreachable"],
    [
      "nobody answers because the server's subscription ended",
      { failure: { reason: "timeout" }, subscriptionEnded: true },
      "subscriptionEnded",
    ],
    [
      "an ended server woken for a day answers",
      { phase: "connected", subscriptionEnded: true },
      null,
    ],
    [
      "no internet says nothing about the subscription",
      { network: "offline", subscriptionEnded: true },
      "phoneOffline",
    ],
    ["network error", { phase: "error", failure: { reason: "network" } }, "unreachable"],
    ["saved but idle", { phase: "available" }, "notConnected"],
    ["refused sign-in", { phase: "error", failure: { reason: "authentication" } }, "signInExpired"],
    ["refused permission", { phase: "error", failure: { reason: "permission" } }, "signInExpired"],
    [
      "a refusal caused by the clock",
      { phase: "error", failure: { reason: "authentication", failureCause: "clock_skew" } },
      "clockWrong",
    ],
    [
      "the computer must update",
      { phase: "error", failure: { reason: "unsupported", serverUpdateRequired: true } },
      "computerOutdated",
    ],
    ["the app must update", { phase: "unsupported", failure: null }, "appOutdated"],
    ["waiting for approval", { failure: { reason: "approval-pending" } }, "waitingForApproval"],
  ])("%s", (_name, over, expected) => {
    expect(computerState(connection(over))).toBe(expected);
  });
});

describe("computerStateText", () => {
  const states: ComputerState[] = [
    "switchedOff",
    "phoneOffline",
    "connecting",
    "notConnected",
    "waitingForApproval",
    "unreachable",
    "signInExpired",
    "clockWrong",
    "computerOutdated",
    "appOutdated",
  ];

  it("offers something to do for every state that is not just waiting", () => {
    const waiting = states.filter((state) => computerStateText(state, "Mac").action === null);
    expect(waiting).toEqual(["connecting", "waitingForApproval"]);
  });

  it("sends an expired sign-in to a new code and an old computer to its page", () => {
    expect(computerStateText("signInExpired", "Mac").action?.does).toBe("pairAgain");
    expect(computerStateText("computerOutdated", "Mac").action?.does).toBe("openComputer");
    expect(computerStateText("switchedOff", "Mac").action?.does).toBe("switchOn");
    expect(computerStateText("subscriptionEnded", "Mac").action?.does).toBe("subscribe");
  });

  it.each(states)("says %s without upstream's words", (state) => {
    expect(computerStateText(state, "Mac").sentence).not.toMatch(
      /environment|host|server|route|tunnel|relay|device|T3/i,
    );
  });
});

describe("pairingCodeRefused", () => {
  const refused = new EnvironmentAuthInvalidError({
    code: "auth_invalid",
    reason: "invalid_credential",
    traceId: "trace-refused",
  });

  it("is the computer turning down the code", () => {
    expect(pairingCodeRefused(mapRemoteEnvironmentError(refused))).toBe(true);
    expect(pairingCodeRefused(mapRemoteDpopEnvironmentError(refused))).toBe(true);
  });

  it("is not a clock that is off, a missing answer, or no failure", () => {
    const clock = new EnvironmentAuthInvalidError({
      code: "auth_invalid",
      reason: "invalid_credential",
      dpopFailureReason: "time_window",
      traceId: "trace-clock",
    });
    expect(pairingCodeRefused(mapRemoteDpopEnvironmentError(clock, "direct"))).toBe(false);
    expect(pairingCodeRefused({ reason: "network" })).toBe(false);
    expect(pairingCodeRefused(undefined)).toBe(false);
  });
});
