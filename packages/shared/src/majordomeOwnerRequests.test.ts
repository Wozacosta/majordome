import type { OrchestrationV2TurnItem } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  ownerRequestAnswers,
  ownerRequestFailureMessage,
  ownerRequestKind,
  ownerRequestView,
} from "./majordomeOwnerRequests.ts";

const request = (delivery?: string) =>
  ({ type: "secret_request", delivery }) as unknown as OrchestrationV2TurnItem;

describe("ownerRequestKind", () => {
  it("tells the two yes-or-no cards from a card that asks for a value", () => {
    expect(ownerRequestKind(request("approval"))).toBe("approval");
    expect(ownerRequestKind(request("private_document"))).toBe("private_document");
    expect(ownerRequestKind(request())).toBeNull();
    expect(ownerRequestKind({ type: "link_request" } as OrchestrationV2TurnItem)).toBeNull();
  });
});

describe("ownerRequestView", () => {
  const item = { label: "Passport", reason: " ", secretStatus: "pending" } as const;

  it("asks while the request waits in its own conversation", () => {
    expect(ownerRequestView("private_document", item, "local")).toMatchObject({
      state: "ask",
      title: "Open “Passport”?",
      reason: null,
    });
    expect(ownerRequestAnswers("private_document")).toMatchObject({
      allow: "Allow once",
      deny: "Don't allow",
    });
    expect(
      ownerRequestView(
        "approval",
        { label: "turn backup syncing off", reason: "You asked.", secretStatus: "pending" },
        "local",
      ),
    ).toMatchObject({
      state: "ask",
      title: "Majordome wants to: turn backup syncing off",
      reason: "You asked.",
    });
    expect(ownerRequestAnswers("approval").allow).toBe("Allow");
  });

  it("offers no answer on a copy of the card in another conversation", () => {
    expect(ownerRequestView("approval", item, "inherited")).toEqual({
      state: "settled",
      outcome: "waiting",
      line: "Passport · Waiting for an answer where it was asked",
    });
  });

  it.each([
    ["approval", "saved", "allowed", "Passport · You allowed it"],
    ["approval", "declined", "closed", "Passport · You said no"],
    ["private_document", "saved", "allowed", "Passport · Allowed once"],
    ["private_document", "declined", "closed", "Passport · Not allowed"],
    ["private_document", "cancelled", "closed", "Passport · Closed without an answer"],
  ] as const)("says how a %s request ended: %s", (kind, secretStatus, outcome, line) => {
    expect(ownerRequestView(kind, { ...item, secretStatus }, "local")).toEqual({
      state: "settled",
      outcome,
      line,
    });
  });
});

describe("ownerRequestFailureMessage", () => {
  it("uses the server's words for a request that closed meanwhile", () => {
    expect(ownerRequestFailureMessage("approval", { reason: "request_closed" })).toBe(
      "This question is no longer waiting for an answer.",
    );
    expect(ownerRequestFailureMessage("private_document", { reason: "not_found" })).toBe(
      "That document is no longer here.",
    );
  });

  it("falls back for anything else, a reason of the other kind included", () => {
    expect(ownerRequestFailureMessage("approval", { reason: "not_found" })).toBe(
      "Something went wrong. Try again.",
    );
    expect(ownerRequestFailureMessage("approval", new Error("socket closed"))).toBe(
      "Something went wrong. Try again.",
    );
  });
});
