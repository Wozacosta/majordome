import { HOSTED_SERVER_NAME } from "@t3tools/shared/majordome";

import type { Fetch } from "./hostedSignup.logic";

/** The account's Majordome server while it is stopped because its subscription ended. */
export interface EndedServer {
  readonly name: string;
  readonly url: string;
  /** When the server and its notes are deleted, in ms; null when the service gave no date. */
  readonly deleteAt: number | null;
}

/** Reads the service's `server` for an account that no longer pays; null for a server that runs. */
export function readEndedServer(live: boolean, server: unknown): EndedServer | null {
  if (live || typeof server !== "object" || server === null) return null;
  const { name, url, stopped, deleteAt } = server as Record<string, unknown>;
  return stopped === true && typeof name === "string" && typeof url === "string"
    ? { name, url, deleteAt: typeof deleteAt === "number" ? deleteAt : null }
    : null;
}

const hostOf = (address: string) =>
  address
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .split(/[/?#]/)[0] ?? "";

/** Which of this phone's computers are the account's ended server, by their saved address. */
export function endedComputerIds<Id extends string>(
  ended: Pick<EndedServer, "url"> | null,
  connections: ReadonlyArray<{ readonly environmentId: Id; readonly httpBaseUrl: string }>,
): ReadonlyArray<Id> {
  const host = ended === null ? "" : hostOf(ended.url);
  if (host === "") return [];
  return connections
    .filter((connection) => hostOf(connection.httpBaseUrl) === host)
    .map((connection) => connection.environmentId);
}

/**
 * The saved addresses of this phone's Majordome servers that do not answer: the ones to ask the
 * service about when the account cannot say, signed out or bought on another account.
 */
export function silentServerAddresses(
  computers: ReadonlyArray<{
    readonly environmentId: string;
    readonly environmentLabel: string;
    readonly isEnabled: boolean;
    readonly connectionState: string;
  }>,
  connections: ReadonlyArray<{ readonly environmentId: string; readonly httpBaseUrl: string }>,
): ReadonlyArray<string> {
  const silent = new Set(
    computers
      .filter(
        (computer) =>
          computer.isEnabled &&
          computer.connectionState !== "connected" &&
          computer.environmentLabel.trim().toLowerCase() === HOSTED_SERVER_NAME.toLowerCase(),
      )
      .map((computer) => computer.environmentId),
  );
  const addresses = connections
    .filter((connection) => silent.has(connection.environmentId))
    .map((connection) => connection.httpBaseUrl.trim())
    .filter((address) => address.startsWith("https://"));
  return [...new Set(addresses)];
}

/**
 * Asks the service whether the server at `address` was stopped because its subscription ended.
 * Undefined when the service did not answer, null when the server is not stopped.
 */
export async function askServerStanding(
  fetch: Fetch,
  broker: string,
  address: string,
): Promise<EndedServer | null | undefined> {
  const url = `${broker.replace(/\/+$/, "")}/v1/hosted/standing?address=${encodeURIComponent(address)}`;
  try {
    const answer = await fetch(url, { cache: "no-store" });
    if (!answer.ok) return undefined;
    const body = await answer.json();
    if (typeof body !== "object" || body === null) return undefined;
    const { stopped, deleteAt } = body as Record<string, unknown>;
    if (stopped !== true) return null;
    return {
      name: hostOf(address).split(".")[0] ?? "",
      url: address,
      deleteAt: typeof deleteAt === "number" ? deleteAt : null,
    };
  } catch {
    return undefined;
  }
}

/**
 * The first of `addresses` the service says ended, null when none did, undefined when the
 * service answered for none of them: what was known then stays.
 */
export async function firstEndedServer(
  fetch: Fetch,
  broker: string,
  addresses: ReadonlyArray<string>,
): Promise<EndedServer | null | undefined> {
  let answered = addresses.length === 0;
  for (const address of addresses) {
    const standing = await askServerStanding(fetch, broker, address);
    if (standing) return standing;
    answered ||= standing === null;
  }
  return answered ? null : undefined;
}

/** The server to connect to again: the one that was ended and that the account now pays for. */
export function serverBack(
  before: EndedServer | null,
  now: { readonly live: boolean; readonly endedServer: EndedServer | null },
): EndedServer | null {
  return before !== null && now.live && now.endedServer === null ? before : null;
}

/**
 * The computers that stopped answering, and whether one of them is new since `before`. A
 * computer counts once per outage: it is forgotten when it connects, not when it tries again.
 */
export function failedComputers(
  before: ReadonlySet<string>,
  computers: ReadonlyArray<{
    readonly environmentId: string;
    readonly isEnabled: boolean;
    readonly connectionState: string;
    readonly connectionError: string | null;
  }>,
): { readonly failed: ReadonlySet<string>; readonly isNew: boolean } {
  const failed = new Set<string>();
  let isNew = false;
  for (const computer of computers) {
    if (!computer.isEnabled || computer.connectionState === "connected") continue;
    const known = before.has(computer.environmentId);
    if (!known && computer.connectionError === null && computer.connectionState !== "error") {
      continue;
    }
    failed.add(computer.environmentId);
    isNew ||= !known;
  }
  return { failed, isNew };
}

/** The day the notes are kept until, as the phone writes dates; null once that day has passed. */
function keptUntil(deleteAt: number | null, now: number, locale?: string): string | null {
  if (deleteAt === null || deleteAt <= now) return null;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(deleteAt);
}

export const SERVER_ENDED = {
  standing: "Subscription ended",
  title: "Your subscription ended",
  subscribe: "Subscribe again",
  note: "Your Majordome server's subscription ended.",
  stopped: "Your Majordome server is stopped.",
} as const;

/** Until when the notes are kept, or nothing to add when the service gave no day. */
export function notesKept(deleteAt: number | null, now = Date.now(), locale?: string): string {
  const day = keptUntil(deleteAt, now, locale);
  return day === null ? "" : `Your notes are kept until ${day}.`;
}

/** The sentence on the server's own row. */
export function serverEndedSentence(
  deleteAt: number | null,
  now = Date.now(),
  locale?: string,
): string {
  return ["The subscription for this Majordome server ended.", notesKept(deleteAt, now, locale)]
    .filter((part) => part !== "")
    .join(" ");
}
