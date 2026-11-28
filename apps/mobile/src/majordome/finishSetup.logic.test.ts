import { expect, it } from "vite-plus/test";

import { claudeSetupRow, finishSteps } from "./finishSetup.logic";

it("offers the sign-in only where the phone may run it", () => {
  expect(claudeSetupRow("signIn", true, "your Majordome server").kind).toBe("signIn");
  expect(claudeSetupRow("signIn", false, "your Majordome server")).toEqual({
    kind: "elsewhere",
    text: "This phone isn't allowed to sign in. Do it on your Majordome server.",
  });
});

it.each(["install", "disabled", "attention"] as const)(
  "sends %s to the computer, which the phone cannot settle",
  (state) => {
    const row = claudeSetupRow(state, true, "Home Mac");
    expect(row.kind).toBe("elsewhere");
    expect(row.text).toContain("Home Mac");
  },
);

it("shows nothing to do while checking or once ready", () => {
  expect(claudeSetupRow("checking", true, "Home Mac").kind).toBe("checking");
  expect(claudeSetupRow("ready", true, "Home Mac").kind).toBe("ready");
});

const fresh = { readyAis: [], aiLater: false, signingIn: false, hasNotes: false };

it("opens the AI first and keeps the notes for after", () => {
  expect(finishSteps(fresh)).toEqual({
    ai: { status: "now", value: null },
    notes: { status: "later" },
    canLeave: false,
  });
});

it("moves to the notes once an AI is signed in, naming it", () => {
  expect(finishSteps({ ...fresh, readyAis: ["ChatGPT", "Gemini"] })).toEqual({
    ai: { status: "done", value: "ChatGPT, Gemini" },
    notes: { status: "now" },
    canLeave: false,
  });
});

it("moves to the notes when the AI is put off, and says so", () => {
  expect(finishSteps({ ...fresh, aiLater: true })).toEqual({
    ai: { status: "later", value: "Later" },
    notes: { status: "now" },
    canLeave: false,
  });
});

it("keeps the AI open while a sign-in is under way, whatever else is ready", () => {
  const steps = finishSteps({
    readyAis: ["ChatGPT"],
    aiLater: true,
    signingIn: true,
    hasNotes: true,
  });
  expect(steps.ai.status).toBe("now");
  expect(steps.canLeave).toBe(false);
});

it("can be left once the notes are there and the AI is answered", () => {
  expect(finishSteps({ ...fresh, readyAis: ["Claude"], hasNotes: true }).canLeave).toBe(true);
  expect(finishSteps({ ...fresh, aiLater: true, hasNotes: true }).canLeave).toBe(true);
  expect(finishSteps({ ...fresh, hasNotes: true }).canLeave).toBe(false);
});
