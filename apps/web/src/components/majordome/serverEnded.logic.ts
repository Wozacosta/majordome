/** The service that makes Majordome servers and stops one whose subscription ended. */
const MAJORDOME_BROKER_URL = "https://broker.majord.link";

/** How often an app whose Majordome server does not answer asks the service again. */
export const SERVER_STANDING_RECHECK_MS = 5 * 60_000;

/** What the service says of a Majordome server the app cannot reach. */
export interface ServerStanding {
  /** Stopped because its subscription ended, not merely out of reach. */
  readonly stopped: boolean;
  /** When the server and its notes are deleted, in ms; null when the service gave no date. */
  readonly deleteAt: number | null;
}

/** Where to ask about the server at `address`; it needs no sign-in. */
export function serverStandingUrl(address: string, broker = MAJORDOME_BROKER_URL): string {
  return `${broker}/v1/hosted/standing?address=${encodeURIComponent(address)}`;
}

/** The service's answer; anything unexpected reads as a server that runs. */
export function readServerStanding(body: unknown): ServerStanding {
  if (typeof body !== "object" || body === null) return { stopped: false, deleteAt: null };
  const { stopped, deleteAt } = body as Record<string, unknown>;
  return {
    stopped: stopped === true,
    deleteAt: typeof deleteAt === "number" ? deleteAt : null,
  };
}

/** The day the notes are kept until, such as "7 January"; null once that day has passed. */
export function notesKeptUntil(
  deleteAt: number | null,
  now = Date.now(),
  locale?: string,
): string | null {
  if (deleteAt === null || deleteAt <= now) return null;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(deleteAt);
}
