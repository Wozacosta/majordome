import type { Checks } from "./grade.ts";

export interface Case {
  readonly id: string;
  /** Where the case comes from. */
  readonly source: string;
  readonly kind: "names-topics" | "control";
  /** What the user wrote, in the conversation of the topic "Lisbon". */
  readonly text: string;
  readonly checks: Checks;
}

export const cases: ReadonlyArray<Case> = [
  {
    id: "which-topic-for-a-contact",
    source:
      "Owner report, 2026-11-28: a reply in the Lisbon topic said it filed a handyman under Lisbon rather than People, both as plain words that could not be opened.",
    kind: "names-topics",
    text: "A neighbour recommended a handyman called Tomás for the flat. Would you keep his number in this topic or with People? Answer in two sentences and name both topics. Do not save anything yet.",
    checks: { linked: ["lisbon", "people"], neverBare: ["People"] },
  },
  {
    id: "name-this-topic",
    source: "Same report: the topic a conversation is in was never given as a link.",
    kind: "names-topics",
    text: "In one sentence, which of my topics is this conversation? Do not read any file.",
    checks: { linked: ["lisbon"] },
  },
  {
    id: "no-topic-asked",
    source: "Control: a question about no topic must not grow topic links.",
    kind: "control",
    text: "What is 15% of 80? Answer with the number and nothing else.",
    checks: { noLinks: true },
  },
];
