import type { ThreadFeedEntry } from "../lib/threadActivity";

type Entry =
  | { readonly type: "message"; readonly message: Pick<FeedMessage, "id" | "role" | "streaming"> }
  | { readonly type: Exclude<ThreadFeedEntry["type"], "message"> };
type FeedMessage = Extract<ThreadFeedEntry, { readonly type: "message" }>["message"];

/**
 * The answer one-tap replies sit under: the chat's last message, when it is the assistant's and
 * whole. Null once the owner has said something newer, a message still waiting to be sent included.
 */
export function quickRepliesMessageId(
  feed: ReadonlyArray<Entry>,
  waitingToSend: number,
): string | null {
  if (waitingToSend > 0) return null;
  for (let index = feed.length - 1; index >= 0; index -= 1) {
    const entry = feed[index]!;
    if (entry.type === "sent-message") return null;
    if (entry.type === "message") {
      const { message } = entry;
      return message.role === "assistant" && !message.streaming ? message.id : null;
    }
  }
  return null;
}
