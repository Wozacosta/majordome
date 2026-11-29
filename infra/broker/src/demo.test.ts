import { describe, expect, it } from "vite-plus/test";

import {
  DEMO_BASELINE_TAG,
  DEMO_RESET_COMMAND,
  DEMO_SCOPES,
  demoPairCommand,
  makeDemo,
  pairingUrlIn,
} from "./demo.ts";
import { BrokerError } from "./errors.ts";

const START = 1_800_000_000_000;
const PRINTED = [
  "▀▄ ▀█▄ ▄ ▄█▄█▀▄",
  "",
  "Pairing URL: https://majordome-demo.fly.dev/pair#token=abc_DEF-123",
  "Token: T2FLGCRVBVXF",
  "Expires: 2026-11-29T11:28:55.459Z",
].join("\n");

function setup(printed = PRINTED) {
  const counts = new Map<string, number>();
  const ran: Array<ReadonlyArray<string>> = [];
  const demo = makeDemo({
    run: async (command) => {
      ran.push(command);
      return printed;
    },
    usage: {
      count: async (key, hour) => {
        const next = (counts.get(`${key}@${hour}`) ?? 0) + 1;
        counts.set(`${key}@${hour}`, next);
        return next;
      },
    },
    now: () => START,
    config: { ttlMinutes: 60, maxPerIpPerHour: 2, maxPerHour: 3 },
  });
  return { demo, ran };
}

const codeOf = (promise: Promise<unknown>) =>
  promise.then(
    () => "ok",
    (error) => (error instanceof BrokerError ? error.code : "other"),
  );

describe("demo links", () => {
  it("gives the link the demo server printed, made with the demo's scopes only", async () => {
    const { demo, ran } = setup();
    expect(await demo.link("1.1.1.1")).toEqual({
      pairingUrl: "https://majordome-demo.fly.dev/pair#token=abc_DEF-123",
    });
    const script = ran[0]?.at(-1) ?? "";
    expect(script).toContain("--ttl 60m");
    for (const scope of DEMO_SCOPES) expect(script).toContain(`--scope ${scope}`);
    expect(script).not.toContain("settings:write");
    expect(script).not.toContain("providers:manage");
  });

  it("limits links per visitor and in all", async () => {
    const { demo } = setup();
    expect(await codeOf(demo.link("1.1.1.1"))).toBe("ok");
    expect(await codeOf(demo.link("1.1.1.1"))).toBe("ok");
    expect(await codeOf(demo.link("1.1.1.1"))).toBe("rate_limited");
    expect(await codeOf(demo.link("2.2.2.2"))).toBe("ok");
    expect(await codeOf(demo.link("3.3.3.3"))).toBe("rate_limited");
  });

  it("says the server did not answer when it printed no link", async () => {
    const { demo } = setup("Majordome is not running.\n");
    expect(await codeOf(demo.link("1.1.1.1"))).toBe("upstream");
  });

  it("resets the notes to the baseline tag as the server's user", async () => {
    const { demo, ran } = setup();
    await demo.reset();
    expect(ran).toEqual([DEMO_RESET_COMMAND]);
    expect(DEMO_RESET_COMMAND.slice(0, 2)).toEqual(["su", "node"]);
    expect(DEMO_RESET_COMMAND.at(-1)).toContain(`git reset -q --hard ${DEMO_BASELINE_TAG}`);
  });

  it("reads the link only from its own line", () => {
    expect(pairingUrlIn("see https://x.fly.dev/pair#token=a")).toBeNull();
    expect(demoPairCommand(5).slice(0, 5)).toEqual(["su", "node", "-s", "/bin/sh", "-c"]);
  });
});
