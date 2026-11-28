import { expect, it } from "vite-plus/test";

import { noteSections } from "./today.logic";
import {
  computerReach,
  dayFromToday,
  daySheet,
  dayTitle,
  indentLine,
  lineEnd,
  markLine,
  noteStatus,
  pageSize,
  reminderStart,
  shiftDay,
  todaySetup,
  todoProgress,
} from "./todayView.logic";

it("moves a day across months, years and leap days", () => {
  expect(shiftDay("2026-11-30", 1)).toBe("2026-12-01");
  expect(shiftDay("2027-01-01", -1)).toBe("2026-12-31");
  expect(shiftDay("2028-03-01", -1)).toBe("2028-02-29");
  expect(shiftDay("2026-11-23", 0)).toBe("2026-11-23");
  expect(shiftDay("someday", 1)).toBe("someday");
});

it("says how far a day is from today, and nothing for today", () => {
  expect(dayFromToday("2026-11-23", "2026-11-23")).toBeNull();
  expect(dayFromToday("2026-11-22", "2026-11-23")).toBe("Yesterday");
  expect(dayFromToday("2026-11-24", "2026-11-23")).toBe("Tomorrow");
  expect(dayFromToday("2026-10-31", "2026-11-02")).toBe("2 days ago");
  expect(dayFromToday("2027-01-02", "2026-12-30")).toBe("In 3 days");
});

it("adds the year to a day's title only when it is another year", () => {
  expect(dayTitle("2026-11-22", "2026-11-23")).toBe("Sunday 22 November");
  expect(dayTitle("2025-12-31", "2026-01-01")).toBe("Wednesday 31 December 2025");
});

it("counts the ticked to-dos at every depth, and has no count for a note without any", () => {
  const note = ["## Do", "- [x] a", "  - [ ] b", "### Later", "1. [X] c", "- not one"].join("\n");
  expect(todoProgress(noteSections(note, "2026-11-23"))).toEqual({ done: 2, total: 3 });
  expect(todoProgress(noteSections("- just a line", "2026-11-23"))).toBeNull();
});

it("counts a computer as reachable only while connected or on its first try", () => {
  expect(computerReach("connected", false)).toBe("connected");
  expect(computerReach("connecting", false)).toBe("connecting");
  expect(computerReach("reconnecting", false)).toBe("unreachable");
  expect(computerReach("error", false)).toBe("unreachable");
  expect(computerReach(undefined, false)).toBe("unreachable");
  expect(computerReach("connected", true)).toBe("unreachable");
});

const SETUP = {
  storeLoaded: true,
  connections: "some",
  hasFolder: false,
  folderComputerKnown: false,
  anyConnected: true,
  anyConnecting: false,
  searching: false,
} as const;

it("names the one thing missing before a note can show", () => {
  expect(todaySetup({ ...SETUP, storeLoaded: false })).toBe("starting");
  expect(todaySetup({ ...SETUP, connections: "loading" })).toBe("starting");
  expect(todaySetup({ ...SETUP, connections: "none" })).toBe("noComputer");
  expect(todaySetup({ ...SETUP, searching: true })).toBe("looking");
  expect(todaySetup(SETUP)).toBe("noFolder");
  expect(todaySetup({ ...SETUP, anyConnected: false, anyConnecting: true })).toBe("looking");
  expect(todaySetup({ ...SETUP, anyConnected: false })).toBe("unreachable");
});

it("shows the folder this phone remembers until its computer is gone from the phone", () => {
  const remembered = { ...SETUP, hasFolder: true, folderComputerKnown: true, anyConnected: false };
  expect(todaySetup(remembered)).toBe("ready");
  expect(todaySetup({ ...remembered, connections: "loading", folderComputerKnown: false })).toBe(
    "ready",
  );
  expect(todaySetup({ ...remembered, connections: "none" })).toBe("noComputer");
  expect(todaySetup({ ...remembered, folderComputerKnown: false })).toBe("unreachable");
});

it("takes ticks only on a note the connected computer just gave", () => {
  const fresh = noteStatus({ reach: "connected", read: "answered", hasNote: true });
  expect(fresh).toEqual({ notice: null, canTick: true, empty: "nothing" });
  expect(noteStatus({ reach: "connected", read: "waiting", hasNote: true }).canTick).toBe(false);
  expect(noteStatus({ reach: "unreachable", read: "answered", hasNote: true })).toEqual({
    notice: "unreachable",
    canTick: false,
    empty: "nothing",
  });
});

it("says why a note is missing instead of waiting for ever", () => {
  const missing = { read: "waiting", hasNote: false } as const;
  expect(noteStatus({ ...missing, reach: "connected" }).empty).toBe("getting");
  expect(noteStatus({ ...missing, reach: "connecting" })).toMatchObject({
    notice: "connecting",
    empty: "later",
  });
  expect(noteStatus({ ...missing, reach: "unreachable" }).empty).toBe("later");
  expect(noteStatus({ reach: "connected", read: "failed", hasNote: false })).toMatchObject({
    notice: "failed",
    empty: null,
  });
  // A copy kept on the phone stays on screen while the read fails.
  expect(noteStatus({ reach: "connected", read: "failed", hasNote: true })).toMatchObject({
    notice: "failed",
    empty: "nothing",
  });
});

it("lays a day out as one sheet: to-dos gathered, those left first, the rest as the journal", () => {
  const sheet = daySheet(
    noteSections(
      [
        "## To do",
        "- [x] Pay the plumber",
        "- [ ] Call the notary",
        "## Journal",
        "- 09:12 Slept badly",
        "  - [ ] Book the train",
        "### Later",
        "- [x] Renew the insurance",
        "## Ideas",
        "A walk before work",
      ].join("\n"),
      "2026-11-28",
    ),
  );
  expect(sheet.todos.map((todo) => [todo.text, todo.index])).toEqual([
    ["Call the notary", 2],
    ["Book the train", 5],
    ["Pay the plumber", 1],
    ["Renew the insurance", 7],
  ]);
  // The heading that only held to-dos is gone, and so is the sub-heading left with nothing under it.
  expect(
    sheet.journal.map((section) => [section.title, section.lines.map((line) => line.text)]),
  ).toEqual([
    ["Journal", ["09:12 Slept badly"]],
    ["Ideas", ["A walk before work"]],
  ]);
});

it("says how much is on the page", () => {
  expect(pageSize(0)).toBeNull();
  expect(pageSize(1)).toBe("1 line");
  expect(pageSize(4)).toBe("4 lines");
});

it("starts a new reminder on the full hour, an hour away at least", () => {
  expect(new Date(reminderStart(new Date(2026, 10, 28, 11, 40))).getHours()).toBe(13);
  expect(new Date(reminderStart(new Date(2026, 10, 28, 23, 5))).getDate()).toBe(29);
});

it("puts the caret at the end of the line tapped", () => {
  const note = "# Bank\nCalled them\n\n- parcel";
  expect(lineEnd(note, 0)).toBe(6);
  expect(lineEnd(note, 1)).toBe(18);
  expect(lineEnd(note, 3)).toBe(note.length);
  expect(lineEnd(note, 99)).toBe(note.length);
});

it("turns the caret's line into a to-do, a bullet or a heading, and back", () => {
  const note = "Bank\nBook train";
  const todo = markLine(note, 8, "todo");
  expect(todo).toEqual({ content: "Bank\n- [ ] Book train", caret: 14 });
  // The same mark again takes it off; another one replaces it.
  expect(markLine(todo.content, todo.caret, "todo")).toEqual({ content: note, caret: 8 });
  expect(markLine(todo.content, todo.caret, "bullet").content).toBe("Bank\n- Book train");
  expect(markLine(note, 0, "heading")).toEqual({ content: "## Bank\nBook train", caret: 3 });
  // A ticked to-do counts as one, and an indented line keeps its indent.
  expect(markLine("  - [x] Done", 12, "bullet").content).toBe("  - Done");
  expect(markLine("", 0, "todo")).toEqual({ content: "- [ ] ", caret: 6 });
});

it("moves the caret's line one step in", () => {
  expect(indentLine("- a\n- b", 7)).toEqual({ content: "- a\n  - b", caret: 9 });
});
