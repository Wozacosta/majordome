import { describe, expect, it } from "vite-plus/test";

import { quickRepliesMessageId } from "./quickReplies.logic";

const said = (id: string, role: "user" | "assistant", streaming = false) =>
  ({ type: "message", message: { id, role, streaming } }) as never;
const work = { type: "activity-group" } as const;

describe("quickRepliesMessageId", () => {
  it("is the last message when the assistant wrote it, whatever work rows follow", () => {
    expect(
      quickRepliesMessageId(
        [said("q", "user"), said("a1", "assistant"), work, said("a2", "assistant"), work],
        0,
      ),
    ).toBe("a2");
  });

  it.each([
    ["the owner spoke last", [said("a", "assistant"), said("q", "user")], 0],
    ["the answer is still being written", [said("a", "assistant", true)], 0],
    ["a message waits to be sent", [said("a", "assistant")], 1],
    [
      "a message sent from elsewhere follows",
      [said("a", "assistant"), { type: "sent-message" } as const],
      0,
    ],
    ["nothing was said", [work], 0],
  ])("is null when %s", (_name, feed, waiting) => {
    expect(quickRepliesMessageId(feed, waiting)).toBeNull();
  });
});
