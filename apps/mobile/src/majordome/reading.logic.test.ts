import type { MajordomeReadingItem } from "@t3tools/contracts";
import { NO_SUBJECT, type ReadingFilters } from "@t3tools/shared/majordomeReadingList";
import { describe, expect, it } from "vite-plus/test";

import {
  activeReadingFilters,
  readingFilterMenu,
  readingRowChoice,
  readingRowMenu,
  readingRowMeta,
  withReadingFilterChoice,
} from "./reading.logic";

const now = new Date(2026, 11, 4, 10);
const item = (overrides: Partial<MajordomeReadingItem> = {}): MajordomeReadingItem => ({
  id: "a",
  url: "https://example.com/post",
  title: "A post",
  kind: "article",
  tags: [],
  addedAt: new Date(2026, 10, 6).toISOString(),
  ...overrides,
});
const subjects = [
  { id: "rust", name: "Rust" },
  { id: "sleep", name: "Sleep" },
];
const ids = (actions: ReadonlyArray<{ readonly id: string }>) => actions.map((action) => action.id);
const none: ReadingFilters = { kind: null, tag: null, hideFinished: true, subject: null };

describe("readingRowMenu", () => {
  it("offers what fits a waiting row, and every entry means something", () => {
    const menu = readingRowMenu(item({ subjectId: "rust" }), subjects, now);
    expect(ids(menu)).toEqual(["star", "snooze", "subject", "tag", "note", "ask", "remove"]);
    const subject = menu.find((action) => action.id === "subject")?.subactions ?? [];
    expect(subject.map((action) => [action.title, action.state])).toEqual([
      ["Rust", "on"],
      ["Sleep", "off"],
      ["No subject", "off"],
    ]);
    const all = menu.flatMap((action) => action.subactions ?? [action]);
    expect(all.map((action) => readingRowChoice(action.id)).includes(null)).toBe(false);
    expect(readingRowChoice("subject:rust")).toEqual({ kind: "subject", subjectId: "rust" });
    expect(readingRowChoice("subject:")).toEqual({ kind: "subject", subjectId: null });
    expect(readingRowChoice("snooze:week")).toEqual({ kind: "snooze", until: "week" });
    expect(readingRowChoice("something-else")).toBeNull();
  });

  it("wakes a snoozed row, reopens a finished one, and leaves subjects out when there are none", () => {
    expect(ids(readingRowMenu(item({ snoozedUntil: "2026-12-20" }), [], now))).toEqual([
      "star",
      "wake",
      "tag",
      "note",
      "ask",
      "remove",
    ]);
    expect(
      ids(readingRowMenu(item({ doneAt: now.toISOString(), starred: true }), [], now)),
    ).toEqual(["unfinish", "unstar", "tag", "note", "ask", "remove"]);
  });

  it("only puts back or deletes what is in the Trash", () => {
    expect(ids(readingRowMenu(item({ deletedAt: now.toISOString() }), subjects, now))).toEqual([
      "restore",
      "delete",
    ]);
  });
});

describe("the Filter menu", () => {
  it("lists only what there is to choose from, with the choice ticked", () => {
    expect(
      ids(readingFilterMenu({ filters: none, subjects: [], kinds: ["article"], tags: [] })),
    ).toEqual(["finished"]);
    const menu = readingFilterMenu({
      filters: { ...none, tag: "ai" },
      subjects,
      kinds: ["article", "video"],
      tags: ["ai", "rust"],
    });
    expect(ids(menu)).toEqual(["finished", "subject", "kind", "tag"]);
    expect(menu[0]?.state).toBe("off");
    const tags = menu.find((action) => action.id === "tag")?.subactions ?? [];
    expect(tags.map((action) => [action.title, action.state])).toEqual([
      ["Every tag", "off"],
      ["#ai", "on"],
      ["#rust", "off"],
    ]);
  });

  it("changes one filter per choice", () => {
    const kinds = ["article", "video"] as const;
    expect(withReadingFilterChoice(none, "finished", kinds).hideFinished).toBe(false);
    expect(withReadingFilterChoice(none, "kind:video", kinds).kind).toBe("video");
    expect(withReadingFilterChoice({ ...none, kind: "video" }, "kind:", kinds).kind).toBeNull();
    expect(withReadingFilterChoice(none, "tag:ai", kinds).tag).toBe("ai");
    expect(withReadingFilterChoice(none, `subject:${NO_SUBJECT}`, kinds).subject).toBe(NO_SUBJECT);
    expect(withReadingFilterChoice({ ...none, subject: "rust" }, "subject:", kinds).subject).toBe(
      null,
    );
  });

  it("says what narrows the list, each with the way to take it off", () => {
    const active = activeReadingFilters(
      { ...none, subject: "rust", kind: "video", tag: "ai" },
      subjects,
    );
    expect(active.map((entry) => entry.label)).toEqual(["Rust", "Videos", "#ai"]);
    expect(active[2]?.without).toEqual({ ...none, subject: "rust", kind: "video" });
    expect(activeReadingFilters(none, subjects)).toEqual([]);
  });
});

describe("readingRowMeta", () => {
  it("joins the source, the length and the day it was saved", () => {
    expect(readingRowMeta(item({ site: "example.com", minutes: 12 }), now)).toMatch(
      /^example\.com · 12 min read · /,
    );
  });

  it("says when a snoozed row is back instead of when it was saved", () => {
    expect(readingRowMeta(item({ snoozedUntil: "2026-12-08" }), now)).toBe("back on Tue 8 Dec");
  });
});
