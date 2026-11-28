import { describe, expect, it } from "vite-plus/test";

import { grade } from "./grade.ts";

describe("topic-links grader", () => {
  it("passes a reply that names its topics as links", () => {
    const reply =
      "Keep it in [Lisbon](app://topic/lisbon), since [People](app://topic/people) only holds birthdays.";
    expect(grade(reply, { linked: ["lisbon", "people"], neverBare: ["People"] })).toEqual({
      pass: true,
      failures: [],
    });
  });

  it("fails a topic named in plain words, even beside its link", () => {
    const reply = "Under Lisbon rather than [People](app://topic/people), since People is empty.";
    expect(grade(reply, { linked: ["lisbon", "people"], neverBare: ["People"] }).failures).toEqual([
      "no link to lisbon",
      "People named without its link",
    ]);
  });

  it("fails a control that links a topic, and ignores other links", () => {
    expect(grade("12, see [docs](https://example.com).", { noLinks: true }).pass).toBe(true);
    expect(grade("12, like [Lisbon](app://topic/lisbon).", { noLinks: true }).failures).toEqual([
      "links a topic nothing asked about",
    ]);
  });
});
