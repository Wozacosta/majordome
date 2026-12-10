import { describe, expect, it } from "vite-plus/test";

import { notesKeptUntil, readServerStanding, serverStandingUrl } from "./serverEnded.logic";

describe("serverStandingUrl", () => {
  it("asks the service about the address, written safely into the query", () => {
    expect(serverStandingUrl("https://majordome-abc.example/", "https://broker.example")).toBe(
      "https://broker.example/v1/hosted/standing?address=https%3A%2F%2Fmajordome-abc.example%2F",
    );
  });
});

describe("readServerStanding", () => {
  it("reads a stopped server and the day it is deleted", () => {
    expect(readServerStanding({ stopped: true, deleteAt: 1_800_000_000_000 })).toEqual({
      stopped: true,
      deleteAt: 1_800_000_000_000,
    });
  });

  it("reads anything else as a server that runs", () => {
    for (const body of [null, "stopped", { stopped: "yes" }, {}]) {
      expect(readServerStanding(body)).toEqual({ stopped: false, deleteAt: null });
    }
    expect(readServerStanding({ stopped: true, deleteAt: "soon" })).toEqual({
      stopped: true,
      deleteAt: null,
    });
  });
});

describe("notesKeptUntil", () => {
  const now = Date.UTC(2026, 11, 10);

  it("names the day the notes go", () => {
    expect(notesKeptUntil(Date.UTC(2027, 0, 7, 12), now, "en-GB")).toBe("7 January");
  });

  it("says nothing without a day, or once it has passed", () => {
    expect(notesKeptUntil(null, now, "en-GB")).toBeNull();
    expect(notesKeptUntil(now - 1, now, "en-GB")).toBeNull();
  });
});
