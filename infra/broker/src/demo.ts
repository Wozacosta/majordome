import { BrokerError } from "./errors.ts";

/**
 * Closed since 2026-11-29: its server answered with one person's own AI account, and AI makers'
 * terms forbid sharing an account. A demo can open again once it answers with no account at all.
 */
export const demoClosed = () => new BrokerError("closed", "The demo is closed for now.");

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

/** The shared demo server store reviewers and testers tried Majordome on (README, "Demo"). */
export function makeDemo(deps: {
  /** Runs a command on the demo server and returns what it printed, or throws. */
  readonly run: (command: ReadonlyArray<string>) => Promise<string>;
}) {
  return {
    reset: async (): Promise<void> => {
      await deps.run(DEMO_RESET_COMMAND);
    },
  };
}
