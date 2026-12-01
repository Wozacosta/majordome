import { EnvironmentId, ProjectId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { bringTargets, serverOwnNotes, type NotesFolderRef } from "./bringNotes.logic";

const mac = EnvironmentId.make("mac");
const server = EnvironmentId.make("server");
const copy = (
  environmentId: EnvironmentId,
  id: string,
  brainId: string | null,
): NotesFolderRef => ({ environmentId, projectId: ProjectId.make(id), title: id, brainId });

const copies = [
  copy(mac, "brain", "b1"),
  copy(server, "brain-on-server", "b1"),
  copy(server, "fresh", "b2"),
];

describe("bringTargets", () => {
  it("offers the other notes folders on the same computer", () => {
    expect(bringTargets(copies, copies[2]!).map((target) => target.title)).toEqual([
      "brain-on-server",
    ]);
    expect(bringTargets(copies, copies[0]!)).toEqual([]);
  });
});

describe("serverOwnNotes", () => {
  it("finds the notes a server started with beside this computer's", () => {
    const found = serverOwnNotes(copies, server, mac);
    expect(found?.into.title).toBe("brain-on-server");
    expect(found?.own.map((own) => own.title)).toEqual(["fresh"]);
  });

  it("says nothing of a server with only one of the two", () => {
    expect(serverOwnNotes(copies.slice(0, 2), server, mac)).toBeNull();
    expect(serverOwnNotes([copies[0]!, copies[2]!], server, mac)).toBeNull();
    expect(serverOwnNotes(copies, server, null)).toBeNull();
  });
});
