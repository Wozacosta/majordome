import { describe, expect, it } from "vite-plus/test";

import {
  claudeProjectFolder,
  defaultModel,
  diskCheck,
  formatChecks,
  healthUrl,
  lockMatchesInstall,
  modeOf,
  nodeMatches,
  parse,
  sameVersion,
} from "./control.ts";

describe("parse", () => {
  it("reads the command, its words and its flags", () => {
    const parsed = parse(["ask", "what", "is", "left?", "--provider", "codex", "--model", "luna"]);
    expect(parsed.command).toBe("ask");
    expect(parsed.positionals).toEqual(["what", "is", "left?"]);
    expect(parsed.flags.provider).toBe("codex");
  });

  it("shows help with no command or with --help", () => {
    expect(parse([]).command).toBe("help");
    expect(parse(["up", "--help"]).command).toBe("help");
  });

  it("refuses two modes at once", () => {
    expect(() => parse(["up", "--new-owner", "--real-ai"])).toThrow("Pick one");
  });

  it("refuses a provider without a model", () => {
    expect(() => parse(["ask", "hi", "--provider", "codex"])).toThrow("go together");
  });
});

describe("modes", () => {
  it("starts with the free replay assistant unless told otherwise", () => {
    expect(modeOf({})).toBe("replay");
    expect(modeOf({ "new-owner": true })).toBe("new-owner");
    expect(modeOf({ "real-ai": true })).toBe("real-ai");
  });

  it("asks the replay assistant for free and a real AI's cheapest model otherwise", () => {
    expect(defaultModel("replay")).toEqual({ provider: "devReplay", model: "showcase" });
    expect(defaultModel("real-ai").model).toBe("claude-haiku-5-5");
  });
});

describe("doctor checks", () => {
  it("compares Node with the version the repo pins", () => {
    expect(nodeMatches("v26.13.1", "26.13.1")).toBe(true);
    expect(nodeMatches("v24.1.0", "26.13.1")).toBe(false);
  });

  it("compares installed packages with the lockfile, past its pnpm document", () => {
    const main = "lockfileVersion: '9.0'\npackages:\n  a@1.0.0: {}\n";
    const lock = `---\nlockfileVersion: '9.0'\nimporters: {}\n---\n${main}`;
    expect(lockMatchesInstall(lock, main)).toBe(true);
    expect(lockMatchesInstall(lock, main.replace("1.0.0", "1.0.1"))).toBe(false);
    expect(lockMatchesInstall(main, main)).toBe(true);
  });

  it("fails under 3 GB of free disk and warns under 10", () => {
    const gb = 1024 ** 3;
    expect(diskCheck(2 * gb).level).toBe("fail");
    expect(diskCheck(8 * gb).level).toBe("warn");
    expect(diskCheck(40 * gb).level).toBe("ok");
  });

  it("prints a fix under a failing check", () => {
    expect(
      formatChecks([
        { name: "vp", level: "fail", detail: "not on PATH", fix: "export PATH=..." },
        { name: "disk", level: "ok", detail: "40.0 GB free" },
      ]),
    ).toBe("FAIL  vp: not on PATH\n        export PATH=...\nok    disk: 40.0 GB free");
  });
});

describe("health", () => {
  it("reads a bare name as a Fly app and a URL as is", () => {
    expect(healthUrl("majordome-example")).toBe(
      "https://majordome-example.fly.dev/.well-known/t3/environment",
    );
    expect(healthUrl("http://127.0.0.1:3774/")).toBe(
      "http://127.0.0.1:3774/.well-known/t3/environment",
    );
  });

  it("matches a version with or without its v", () => {
    expect(sameVersion("0.10.120", "v0.10.120")).toBe(true);
    expect(sameVersion("0.10.119", "v0.10.120")).toBe(false);
    expect(sameVersion(null, "v0.10.120")).toBe(false);
  });
});

it("finds the folder Claude keeps a notes folder's sessions in", () => {
  expect(claudeProjectFolder("/private/tmp/majordome-control/notes")).toBe(
    "-private-tmp-majordome-control-notes",
  );
});
