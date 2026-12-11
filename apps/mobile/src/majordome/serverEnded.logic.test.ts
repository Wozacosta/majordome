import { expect, it } from "vite-plus/test";

import {
  endedComputerIds,
  failedComputers,
  firstEndedServer,
  notesKept,
  readEndedServer,
  serverBack,
  serverEndedSentence,
  silentServerAddresses,
} from "./serverEnded.logic";

const DELETE_AT = Date.UTC(2026, 11, 28, 12);
const NOW = Date.UTC(2026, 10, 28, 12);
const stopped = {
  name: "majordome-abc",
  url: "https://majordome-abc.fly.dev",
  stopped: true,
  deleteAt: DELETE_AT,
};
const ended = { name: stopped.name, url: stopped.url, deleteAt: DELETE_AT };

it("knows an ended server only as one stopped under an account that no longer pays", () => {
  expect(readEndedServer(false, stopped)).toEqual(ended);
  expect(readEndedServer(false, { ...stopped, deleteAt: null })).toEqual({
    ...ended,
    deleteAt: null,
  });
  // Paid again: the service starts it, whatever the answer still says.
  expect(readEndedServer(true, stopped)).toBeNull();
  // Woken for a day to get the notes out: it answers.
  expect(readEndedServer(false, { ...stopped, stopped: false })).toBeNull();
  // Deleted after the retention period.
  expect(readEndedServer(false, null)).toBeNull();
  expect(readEndedServer(false, { stopped: true })).toBeNull();
});

it("finds the ended server among this phone's computers by its address", () => {
  const connections = [
    { environmentId: "server", httpBaseUrl: "https://Majordome-ABC.fly.dev/" },
    { environmentId: "bare", httpBaseUrl: "majordome-abc.fly.dev" },
    { environmentId: "mac", httpBaseUrl: "https://k7m2xq9d.majord.link" },
    { environmentId: "other", httpBaseUrl: "https://majordome-abcd.fly.dev" },
  ];
  expect(endedComputerIds(ended, connections)).toEqual(["server", "bare"]);
  expect(endedComputerIds(null, connections)).toEqual([]);
  expect(endedComputerIds({ url: "" }, [{ environmentId: "empty", httpBaseUrl: "" }])).toEqual([]);
});

it("connects again only to a server that was ended and is paid for now", () => {
  expect(serverBack(ended, { live: true, endedServer: null })).toBe(ended);
  expect(serverBack(ended, { live: false, endedServer: ended })).toBeNull();
  // Deleted meanwhile: there is nothing to connect to.
  expect(serverBack(ended, { live: false, endedServer: null })).toBeNull();
  expect(serverBack(null, { live: true, endedServer: null })).toBeNull();
});

it("asks about the account once per outage of a computer", () => {
  const computer = (connectionState: string, connectionError: string | null = null) => ({
    environmentId: "server",
    isEnabled: true,
    connectionState,
    connectionError,
  });
  const none = new Set<string>();
  expect(failedComputers(none, [computer("connecting")]).isNew).toBe(false);
  const first = failedComputers(none, [computer("reconnecting", "Nobody answered")]);
  expect(first).toEqual({ failed: new Set(["server"]), isNew: true });
  // The next tries of the same outage, with or without the failure still shown.
  expect(failedComputers(first.failed, [computer("reconnecting")])).toEqual({
    failed: first.failed,
    isNew: false,
  });
  expect(failedComputers(first.failed, [computer("error", "Refused")]).isNew).toBe(false);
  expect(failedComputers(first.failed, [computer("connected")]).failed.size).toBe(0);
  expect(failedComputers(none, [computer("error")]).isNew).toBe(true);
  expect(failedComputers(none, [{ ...computer("error", "Refused"), isEnabled: false }]).isNew).toBe(
    false,
  );
});

it("says until when the notes are kept, and no date once it has passed", () => {
  expect(notesKept(DELETE_AT, NOW, "en-GB")).toBe("Your notes are kept until 28 December.");
  expect(notesKept(DELETE_AT, NOW, "fr-FR")).toBe("Your notes are kept until 28 décembre.");
  expect(notesKept(DELETE_AT, DELETE_AT, "en-GB")).toBe("");
  expect(serverEndedSentence(DELETE_AT, NOW, "en-GB")).toBe(
    "The subscription for this Majordome server ended. Your notes are kept until 28 December.",
  );
  expect(serverEndedSentence(null, NOW, "en-GB")).toBe(
    "The subscription for this Majordome server ended.",
  );
});

it("asks only about the Majordome servers that do not answer, by their saved address", () => {
  const computer = {
    environmentId: "a",
    environmentLabel: "Majordome server",
    isEnabled: true,
    connectionState: "reconnecting",
  };
  const computers = [
    computer,
    { ...computer, environmentId: "b", connectionState: "connected" },
    { ...computer, environmentId: "c", environmentLabel: "Studio Mac" },
    { ...computer, environmentId: "d", isEnabled: false },
    { ...computer, environmentId: "e" },
  ];
  const connections = ["a", "b", "c", "d"].map((environmentId) => ({
    environmentId,
    httpBaseUrl: `https://majordome-${environmentId}.fly.dev`,
  }));
  connections.push({ environmentId: "e", httpBaseUrl: "http://192.168.1.20:3774" });
  expect(silentServerAddresses(computers, connections)).toEqual(["https://majordome-a.fly.dev"]);
});

it("learns from the service, without an account, that a silent server's subscription ended", async () => {
  const asked: string[] = [];
  const service = (answers: Record<string, unknown>) => async (url: string) => {
    asked.push(url);
    const address = new URL(url).searchParams.get("address") ?? "";
    const body = answers[address];
    if (body === undefined) throw new Error("offline");
    return { ok: true, status: 200, json: async () => body };
  };
  const running = { stopped: false, deleteAt: null };
  const addresses = [stopped.url.replace("abc", "xyz"), stopped.url];

  expect(
    await firstEndedServer(
      service({ [addresses[0]!]: running, [stopped.url]: stopped }),
      "https://broker.example/",
      addresses,
    ),
  ).toEqual(ended);
  expect(asked[0]).toBe(
    `https://broker.example/v1/hosted/standing?address=${encodeURIComponent(addresses[0]!)}`,
  );
  expect(
    await firstEndedServer(service({ [stopped.url]: running }), "https://b.example", [stopped.url]),
  ).toBeNull();
  expect(await firstEndedServer(service({}), "https://b.example", [stopped.url])).toBeUndefined();
  expect(await firstEndedServer(service({}), "https://b.example", [])).toBeNull();
});
