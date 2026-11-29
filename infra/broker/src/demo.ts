import { BrokerError } from "./errors.ts";

const HOUR_MS = 60 * 60 * 1000;

/**
 * What a demo visitor may do: chat, Today, topics and notes. No settings, so nobody can sign the
 * shared AI account out, and no access to the server's other connections.
 */
export const DEMO_SCOPES = [
  "orchestration:read",
  "orchestration:operate",
  "filesystem:read",
] as const;

/** The command run on the demo server; `majord pair` prints the link on its own line. */
export const demoPairCommand = (ttlMinutes: number): ReadonlyArray<string> => [
  "su",
  "node",
  "-s",
  "/bin/sh",
  "-c",
  [
    "HOME=/data majord pair",
    `--ttl ${ttlMinutes}m`,
    "--label 'Demo visitor'",
    ...DEMO_SCOPES.map((scope) => `--scope ${scope}`),
  ].join(" "),
];

/** The tag on the demo's notes that each night goes back to; see README, "Demo". */
export const DEMO_BASELINE_TAG = "demo-baseline";

/** Puts the demo's notes, topics and Today back as they were at the tag. Chats are kept. */
export const DEMO_RESET_COMMAND: ReadonlyArray<string> = [
  "su",
  "node",
  "-s",
  "/bin/sh",
  "-c",
  `cd /data/Majordome && git reset -q --hard ${DEMO_BASELINE_TAG} && git clean -fdq`,
];

export const pairingUrlIn = (output: string): string | null =>
  /^Pairing URL: (https:\/\/\S+\/pair#token=\S+)$/m.exec(output)?.[1] ?? null;

export interface DemoUsageStore {
  /** Adds one to the count for `key` in that hour and returns the new count. */
  readonly count: (key: string, hour: number) => Promise<number>;
}

/** The shared demo server store reviewers and testers try Majordome on (README, "Demo"). */
export function makeDemo(deps: {
  /** Runs a command on the demo server and returns what it printed, or throws. */
  readonly run: (command: ReadonlyArray<string>) => Promise<string>;
  readonly usage: DemoUsageStore;
  readonly now: () => number;
  readonly config: {
    readonly ttlMinutes: number;
    readonly maxPerIpPerHour: number;
    readonly maxPerHour: number;
  };
}) {
  return {
    /** A link that pairs one device with the demo server, limited to `DEMO_SCOPES`. */
    link: async (clientIp: string): Promise<{ readonly pairingUrl: string }> => {
      const hour = Math.floor(deps.now() / HOUR_MS);
      if (
        (await deps.usage.count(`demo:ip:${clientIp}`, hour)) > deps.config.maxPerIpPerHour ||
        (await deps.usage.count("demo:all", hour)) > deps.config.maxPerHour
      ) {
        throw new BrokerError("rate_limited", "Too many demo links this hour. Try again later.");
      }
      const output = await deps.run(demoPairCommand(deps.config.ttlMinutes));
      const pairingUrl = pairingUrlIn(output);
      if (pairingUrl === null) {
        // Never the output itself: it can hold a working code.
        console.error("The demo server printed no pairing link", output.length);
        throw new BrokerError("upstream", "The demo server did not answer. Try again in a minute.");
      }
      return { pairingUrl };
    },
    reset: async (): Promise<void> => {
      await deps.run(DEMO_RESET_COMMAND);
    },
  };
}
