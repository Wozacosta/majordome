import { describe, expect, it } from "@effect/vitest";
import { ProjectId } from "@t3tools/contracts";

import type { MajordomeState } from "../majordome/MajordomeStateReport.ts";
import { formatMajordomeState } from "./state.ts";

const HOSTED_URL = "https://majordome-ada.example.com";

/** The page said "Running, with your notes on it"; the computer had lost its connection. */
const lostConnection: MajordomeState = {
  checkedAt: "2026-12-14T18:30:00.000Z",
  app: {
    serverVersion: "0.10.126",
    environmentId: "env-ada-laptop",
    label: "Ada's laptop",
    platform: { os: "darwin", arch: "arm64" },
    hosted: false,
    hostedKind: null,
    startedAt: "2026-12-14T08:00:00.000Z",
    home: "/home/ada/.majordome/userdata",
    baseDir: "/home/ada/.majordome",
  },
  notesFolders: [
    {
      projectId: ProjectId.make("project-ada-notes"),
      title: "Ada's notes",
      path: "/home/ada/notes",
      archived: false,
    },
  ],
  serverMove: {
    move: {
      projectId: "project-ada-notes",
      notesFolder: "Ada's notes",
      startedAt: "2026-12-10T10:00:00.000Z",
      phase: "ready",
      location: "fra",
      hosted: true,
      own: false,
      routinesOnServer: true,
      server: {
        name: null,
        url: HOSTED_URL,
        label: "Majordome server",
        environmentId: "env-ada-hosted",
      },
      steps: [
        { id: "start", state: "done", problem: null },
        { id: "pair", state: "done", problem: null },
        { id: "notes", state: "done", problem: null },
      ],
    },
    removal: null,
  },
  keepInStep: [
    {
      projectId: "project-ada-notes",
      title: "Ada's notes",
      path: "/home/ada/notes",
      summary: "Not kept in step with another machine: no link is recorded.",
      link: null,
      heardFrom: null,
      syncRunning: false,
    },
  ],
  connectedClients: [
    {
      label: "Ada's phone",
      kind: "mobile",
      os: "iOS",
      browser: null,
      method: "dpop-access-token",
      subject: "one-time-token",
      createdAt: "2026-12-01T09:00:00.000Z",
      expiresAt: "2026-12-31T09:00:00.000Z",
      lastSeenAt: "2026-12-14T07:45:00.000Z",
      connectedNow: false,
    },
  ],
  aiAccounts: [
    {
      instanceId: "claudeAgent",
      ai: "Claude",
      enabled: true,
      installed: true,
      state: "ready",
      signIn: "signed in",
      message: null,
      checkedAt: "2026-12-14T08:00:00.000Z",
    },
  ],
  hostedStanding: {
    address: HOSTED_URL,
    because: "moved to",
    stopped: false,
    deleteAt: null,
  },
  recentFailures: {
    windowFrom: "2026-12-13T18:30:00.000Z",
    coveredFrom: "2026-12-13T18:30:00.000Z",
    complete: true,
    failures: [
      {
        name: "ws.rpc.majordome.serverMove.issuePairingLink",
        message: "The new server no longer accepts this computer's connection.",
        count: 3,
        firstAt: "2026-12-14T16:00:00.000Z",
        lastAt: "2026-12-14T17:02:00.000Z",
        alsoIn: ["MajordomeServerMove.issuePairingLink"],
      },
    ],
    leftOut: 0,
  },
  notesFolderStatus: {
    projectId: "project-ada-notes",
    backup: null,
    routines: {
      runBy: "another computer",
      blocked: null,
      limits: null,
      pausedForToday: false,
    },
  },
  unreadable: [{ part: "connectedClients", reason: "The sessions table is locked." }],
};

describe("formatMajordomeState", () => {
  it("puts the hidden failure first, then each part in a block", () => {
    expect(formatMajordomeState(lostConnection)).toBe(
      [
        "Ada's laptop · Majordome 0.10.126 · darwin arm64 · started 2026-12-14T08:00:00.000Z · checked 2026-12-14T18:30:00.000Z",
        "Home: /home/ada/.majordome/userdata",
        "",
        "Failures in the last 24 hours",
        "  3× ws.rpc.majordome.serverMove.issuePairingLink, last at 2026-12-14T17:02:00.000Z",
        "    The new server no longer accepts this computer's connection.",
        "    also in: MajordomeServerMove.issuePairingLink",
        "",
        "Could not read",
        "  connectedClients: The sessions table is locked.",
        "",
        "Keeping notes in step",
        "  Ada's notes: Not kept in step with another machine: no link is recorded.",
        "  Routines run on another computer",
        "",
        "Server move",
        "  Ada's notes → Majordome server (hosted by Majordome): ready, started 2026-12-10T10:00:00.000Z",
        `    ${HOSTED_URL}`,
        "    steps: start done, pair done, notes done",
        "    routines run on the server",
        "",
        "Hosted server",
        `  ${HOSTED_URL} (moved to): not stopped for an ended subscription`,
        "",
        "Connected devices and apps",
        "  Ada's phone (mobile, iOS): last seen 2026-12-14T07:45:00.000Z, until 2026-12-31T09:00:00.000Z",
        "",
        "AI accounts",
        "  Claude (claudeAgent): signed in, ready",
      ].join("\n"),
    );
  });

  it("says none for an empty part and could not be read for a null one", () => {
    const text = formatMajordomeState({
      ...lostConnection,
      app: null,
      serverMove: null,
      hostedStanding: null,
      recentFailures: {
        windowFrom: "2026-12-13T18:30:00.000Z",
        coveredFrom: "2026-12-13T18:30:00.000Z",
        complete: true,
        failures: [],
        leftOut: 0,
      },
      keepInStep: null,
      unreadable: [],
    });
    expect(text).toContain("Failures in the last 24 hours\n  none");
    expect(text).toContain("Keeping notes in step\n  could not be read");
    expect(text).toContain("Server move\n  none");
    expect(text).toContain("Hosted server\n  none");
  });

  it("says when the trace files do not reach back a whole day", () => {
    const text = formatMajordomeState({
      ...lostConnection,
      recentFailures: {
        windowFrom: "2026-12-13T18:30:00.000Z",
        coveredFrom: "2026-12-14T00:40:00.000Z",
        complete: false,
        failures: [],
        leftOut: 2,
      },
    });
    expect(text).toContain(
      "Failures in the last 24 hours\n  The kept trace files only reach back to 2026-12-14T00:40:00.000Z.\n  and 2 rarer kinds left out",
    );
  });

  it("says when the hosted server was stopped and when its notes go", () => {
    const text = formatMajordomeState({
      ...lostConnection,
      hostedStanding: {
        address: HOSTED_URL,
        because: "kept in step",
        stopped: true,
        deleteAt: "2027-01-05T00:00:00.000Z",
      },
    });
    expect(text).toContain(
      `${HOSTED_URL} (kept in step): stopped, its subscription ended; its notes are deleted on 2027-01-05T00:00:00.000Z`,
    );
  });
});
