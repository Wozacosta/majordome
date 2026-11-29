import { describe, expect, it } from "vite-plus/test";

import { DEMO_BASELINE_TAG, DEMO_RESET_COMMAND, makeDemo } from "./demo.ts";
import worker from "./worker.ts";

type Incoming = Parameters<typeof worker.fetch>[0];
type Env = Parameters<typeof worker.fetch>[1];
type Context = Parameters<typeof worker.fetch>[2];

describe("demo", () => {
  it("hands out no link, even with a demo server set: the demo is closed", async () => {
    const env = {
      ZONE_NAME: "majord.link",
      ACCOUNT_PAGE_ORIGIN: "https://majord.me",
      FLY_API_TOKEN: "fly-token",
      DEMO_APP: "majordome-demo",
    } as Env;
    const answer = await worker.fetch(
      new Request("https://broker.majord.link/v1/demo", {
        method: "POST",
        headers: { origin: "https://majord.me" },
      }) as Incoming,
      env,
      { waitUntil: () => {} } as unknown as Context,
    );
    expect(answer.status).toBe(410);
    expect(answer.headers.get("access-control-allow-origin")).toBe("https://majord.me");
    expect(await answer.json()).toEqual({
      error: "closed",
      message: "The demo is closed for now.",
    });
  });

  it("resets the notes to the baseline tag as the server's user", async () => {
    const ran: Array<ReadonlyArray<string>> = [];
    await makeDemo({
      run: async (command) => {
        ran.push(command);
        return "";
      },
    }).reset();
    expect(ran).toEqual([DEMO_RESET_COMMAND]);
    expect(DEMO_RESET_COMMAND.slice(0, 2)).toEqual(["su", "node"]);
    expect(DEMO_RESET_COMMAND.at(-1)).toContain(`git reset -q --hard ${DEMO_BASELINE_TAG}`);
  });
});
