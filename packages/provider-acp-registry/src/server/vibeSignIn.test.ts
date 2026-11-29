import { assert, it } from "@effect/vitest";
import { AcpRequestError } from "effect-acp/errors";

import { mistralVibeRequiresSignIn } from "./adapter.ts";

it("reads Vibe's failed sign-in page as a signed-out account", () => {
  const vibeError = (code: number, errorMessage: string) =>
    new AcpRequestError({ method: "session/new", code, errorMessage });
  // What Vibe answered on a server once its key was removed.
  assert.isTrue(
    mistralVibeRequiresSignIn(vibeError(-32603, "Failed to open browser for sign-in.")),
  );
  assert.isTrue(mistralVibeRequiresSignIn(vibeError(-32000, "Authentication required")));
  assert.isFalse(mistralVibeRequiresSignIn(vibeError(-31001, "Rate limit exceeded")));
  assert.isFalse(mistralVibeRequiresSignIn(new Error("Failed to open browser for sign-in.")));
});
