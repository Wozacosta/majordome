#!/usr/bin/env node
// @effect-diagnostics nodeBuiltinImport:off globalConsole:off globalDate:off globalTimers:off extendsNativeError:off globalFetch:off - A terminal tool that waits on a process and a port; plain Node keeps it short.
// One command for checking Majordome from a terminal: the checkout's health, a throwaway copy of
// the app, a chat in it, a signed-in request to it, and which release each server runs.
// Usage: docs/contributing/control.md.
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeFSP from "node:fs/promises";
import * as NodeNet from "node:net";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import * as NodeUtil from "node:util";

const ROOT = NodePath.resolve(import.meta.dirname, "..");
const CLI = NodePath.join(ROOT, "apps/server/src/bin.ts");
const TMP = NodeFS.realpathSync(NodeOS.tmpdir());
// One copy on this Mac at a time: it also runs the installed app and other threads' work.
const HOME = NodePath.join(TMP, "majordome-control");
const STATE_FILE = NodePath.join(TMP, "majordome-control.json");
const LOG_FILE = NodePath.join(TMP, "majordome-control.log");
const DEFAULT_WEB_PORT = 5821;
const LIVE_INSTALL_ORIGIN = "http://127.0.0.1:3774";
const UP_TIMEOUT_MS = 5 * 60_000;
const DISK_FAIL_BYTES = 3 * 1024 ** 3;
const DISK_WARN_BYTES = 10 * 1024 ** 3;
const VITE_PLUS_BIN = "~/.local/share/vite-plus/bin";

/** Free recorded turns, a new owner with no AI yet, or this machine's signed-in AI accounts. */
export type CopyMode = "replay" | "new-owner" | "real-ai";

export interface CopyState {
  readonly pid: number;
  readonly checkout: string;
  readonly home: string;
  readonly origin: string;
  readonly mode: CopyMode;
  readonly startedAt: string;
}

export interface Check {
  readonly name: string;
  readonly level: "ok" | "warn" | "fail";
  readonly detail: string;
  readonly fix?: string;
}

class ControlError extends Error {}

export const HELP = `vp run control <command>

  doctor                         Is this checkout ready to test? Node, packages, hooks, disk.
  up [--new-owner|--real-ai]     Start a throwaway copy of the app. Default: free replay assistant.
       [--port <web port>]       --new-owner: no AI yet. --real-ai: your signed-in AI accounts.
  status                         Is a copy up, where, and from which checkout.
  pair                           A fresh sign-in link for the copy, for a browser tab.
  ask "<message>"                Run a chat in the copy's notes folder and print the answer.
       [--provider <id> --model <slug>]
  request <METHOD> <path>        A signed-in request to the copy's server.
       [--body '<json>'] [--status <code>] [--contains <text>]
  health [--version <v>] [<url or Fly app>...]
                                 Which release each server runs. Default: this Mac's install and
                                 every Majordome app on Fly, against the latest release tag.
  down [--keep]                  Stop the copy and delete its files (--keep leaves them).
`;

export interface Parsed {
  readonly command: string;
  readonly positionals: ReadonlyArray<string>;
  readonly flags: {
    readonly "new-owner"?: boolean;
    readonly "real-ai"?: boolean;
    readonly port?: string;
    readonly provider?: string;
    readonly model?: string;
    readonly body?: string;
    readonly status?: string;
    readonly contains?: string;
    readonly version?: string;
    readonly keep?: boolean;
    readonly help?: boolean;
  };
}

export const parse = (argv: ReadonlyArray<string>): Parsed => {
  const { positionals, values } = NodeUtil.parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      "new-owner": { type: "boolean" },
      "real-ai": { type: "boolean" },
      port: { type: "string" },
      provider: { type: "string" },
      model: { type: "string" },
      body: { type: "string" },
      status: { type: "string" },
      contains: { type: "string" },
      version: { type: "string" },
      keep: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command = "help", ...rest] = positionals;
  if (values["new-owner"] && values["real-ai"]) {
    throw new ControlError("Pick one of --new-owner and --real-ai.");
  }
  if ((values.provider === undefined) !== (values.model === undefined)) {
    throw new ControlError("--provider and --model go together.");
  }
  return { command: values.help ? "help" : command, positionals: rest, flags: values };
};

export const modeOf = (flags: Parsed["flags"]): CopyMode =>
  flags["real-ai"] ? "real-ai" : flags["new-owner"] ? "new-owner" : "replay";

/** The model a chat goes to when `ask` names none: the copy's own default for its mode. */
export const defaultModel = (mode: CopyMode) =>
  mode === "replay"
    ? { provider: "devReplay", model: "showcase" }
    : { provider: "claudeAgent", model: "claude-haiku-5-5" };

/** `v26.13.1` against the root package.json's `26.13.1`. */
export const nodeMatches = (running: string, wanted: string) =>
  running.replace(/^v/, "") === wanted.trim();

/**
 * pnpm keeps a copy of the lockfile it installed. The repo's lockfile starts with a document
 * pinning pnpm itself, which the copy leaves out.
 */
export const lockMatchesInstall = (lock: string, installed: string) => {
  const documents = lock.split(/^---\n/m);
  return (documents.at(-1) ?? "") === installed;
};

/** Where Claude keeps its sessions for a folder: every character but letters and digits is `-`. */
export const claudeProjectFolder = (folder: string) => folder.replace(/[^a-zA-Z0-9]/g, "-");

export const diskCheck = (freeBytes: number): Check => {
  const detail = `${(freeBytes / 1024 ** 3).toFixed(1)} GB free`;
  if (freeBytes < DISK_FAIL_BYTES) {
    return {
      name: "disk",
      level: "fail",
      detail,
      fix: "Remove merged worktrees and orphaned Xcode DerivedData folders.",
    };
  }
  if (freeBytes < DISK_WARN_BYTES) {
    return { name: "disk", level: "warn", detail: `${detail}: too little for a phone build` };
  }
  return { name: "disk", level: "ok", detail };
};

/** `v0.10.120` and `0.10.120` are the same release. */
export const sameVersion = (reported: string | null, wanted: string) =>
  reported !== null && reported.replace(/^v/, "") === wanted.replace(/^v/, "");

/** A target given to `health`: a URL as is, a bare name as a Fly app. */
export const healthUrl = (target: string) =>
  /^https?:\/\//.test(target)
    ? `${target.replace(/\/$/, "")}/.well-known/t3/environment`
    : `https://${target}.fly.dev/.well-known/t3/environment`;

export const formatChecks = (checks: ReadonlyArray<Check>) =>
  checks
    .map((check) => {
      const mark = check.level === "ok" ? "ok  " : check.level === "warn" ? "warn" : "FAIL";
      const fix = check.fix === undefined ? "" : `\n        ${check.fix}`;
      return `${mark}  ${check.name}: ${check.detail}${fix}`;
    })
    .join("\n");

const run = (
  command: string,
  args: ReadonlyArray<string>,
  options: { readonly cwd?: string; readonly allowFail?: boolean } = {},
) => {
  const result = NodeChildProcess.spawnSync(command, args, {
    cwd: options.cwd ?? ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (!options.allowFail && result.status !== 0) {
    throw new ControlError(
      `${NodePath.basename(command)} ${args.slice(0, 3).join(" ")} failed:\n${result.stderr || result.stdout}`,
    );
  }
  return result;
};

/** The server's own CLI, pointed at the copy's home. */
const cli = (args: ReadonlyArray<string>, options: { readonly allowFail?: boolean } = {}) =>
  run(process.execPath, [CLI, ...args, "--base-dir", HOME], options);

const onPath = (name: string) =>
  (process.env.PATH ?? "")
    .split(NodePath.delimiter)
    .some((entry) => entry !== "" && NodeFS.existsSync(NodePath.join(entry, name)));

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const readState = (): CopyState | undefined => {
  try {
    return JSON.parse(NodeFS.readFileSync(STATE_FILE, "utf8")) as CopyState;
  } catch {
    return undefined;
  }
};

const liveState = () => {
  const state = readState();
  return state !== undefined && alive(state.pid) ? state : undefined;
};

const requireCopy = () => {
  const state = liveState();
  if (state === undefined) throw new ControlError("No copy is up. Start one: vp run control up");
  return state;
};

const listening = (port: number) =>
  new Promise<boolean>((resolve) => {
    const socket = NodeNet.connect({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const logTail = () => {
  try {
    return NodeFS.readFileSync(LOG_FILE, "utf8").split("\n").slice(-30).join("\n");
  } catch {
    return "(no log)";
  }
};

/** The copy's server origin, which the server records once it listens. */
const serverOrigin = (state: CopyState) => {
  const file = NodePath.join(state.home, "userdata", "server-runtime.json");
  try {
    const { origin } = JSON.parse(NodeFS.readFileSync(file, "utf8")) as { origin?: string };
    if (origin !== undefined) return origin;
  } catch {
    // Not written yet.
  }
  throw new ControlError(`The copy's server has not said where it listens yet (${file}).`);
};

const doctor = async () => {
  const checks: Array<Check> = [];
  const pkg = JSON.parse(NodeFS.readFileSync(NodePath.join(ROOT, "package.json"), "utf8")) as {
    engines: { node: string };
  };
  const pathFix = `export PATH="${VITE_PLUS_BIN}:$PATH"`;
  checks.push(
    nodeMatches(process.version, pkg.engines.node)
      ? { name: "node", level: "ok", detail: process.version }
      : {
          name: "node",
          level: "fail",
          detail: `${process.version}, the repo wants ${pkg.engines.node}`,
          fix: pathFix,
        },
  );
  checks.push(
    onPath("vp")
      ? { name: "vp", level: "ok", detail: "on PATH" }
      : { name: "vp", level: "fail", detail: "not on PATH", fix: pathFix },
  );

  const installed = NodePath.join(ROOT, "node_modules/.pnpm/lock.yaml");
  if (!NodeFS.existsSync(installed)) {
    checks.push({ name: "packages", level: "fail", detail: "not installed", fix: "vp install" });
  } else {
    const lock = NodeFS.readFileSync(NodePath.join(ROOT, "pnpm-lock.yaml"), "utf8");
    checks.push(
      lockMatchesInstall(lock, NodeFS.readFileSync(installed, "utf8"))
        ? { name: "packages", level: "ok", detail: "match pnpm-lock.yaml" }
        : {
            name: "packages",
            level: "warn",
            detail: "differ from pnpm-lock.yaml",
            fix: "vp install",
          },
    );
  }

  const hooksPath = run("git", ["config", "core.hooksPath"], { allowFail: true }).stdout.trim();
  const preCommit = NodePath.join(ROOT, ".vite-hooks/pre-commit");
  const guarded =
    hooksPath !== "" &&
    NodeFS.existsSync(preCommit) &&
    NodeFS.readFileSync(preCommit, "utf8").includes("check-private-terms");
  checks.push(
    guarded
      ? { name: "hooks", level: "ok", detail: "private-terms check runs on commit" }
      : {
          name: "hooks",
          level: "fail",
          detail: "git hooks are not installed",
          fix: "vp config --no-agent",
        },
  );
  const terms = NodePath.join(NodeOS.homedir(), ".majordome/private-terms.txt");
  checks.push(
    NodeFS.existsSync(terms)
      ? { name: "private terms", level: "ok", detail: "list present" }
      : {
          name: "private terms",
          level: "warn",
          detail: "~/.majordome/private-terms.txt is missing: the hooks check only CI's list",
        },
  );

  const disk = await NodeFSP.statfs(ROOT);
  checks.push(diskCheck(disk.bavail * disk.bsize));

  const leaks = ["VITE_HTTP_URL", "VITE_WS_URL"].filter((name) => process.env[name] !== undefined);
  checks.push(
    leaks.length === 0
      ? { name: "environment", level: "ok", detail: "no dev URL overrides" }
      : {
          name: "environment",
          level: "fail",
          detail: `${leaks.join(" and ")} set: the web app would talk to another server`,
          fix: `unset ${leaks.join(" ")}`,
        },
  );

  const state = liveState();
  checks.push({
    name: "copy",
    level: "ok",
    detail:
      state === undefined
        ? "none up"
        : `${state.mode} copy up at ${state.origin} (${state.checkout})`,
  });

  console.log(formatChecks(checks));
  if (checks.some((check) => check.level === "fail")) process.exitCode = 1;
};

const up = async (flags: Parsed["flags"]) => {
  const running = liveState();
  if (running !== undefined) {
    throw new ControlError(
      `A copy is already up at ${running.origin}, started from ${running.checkout} at ${running.startedAt}.\nStop it first: vp run control down`,
    );
  }
  const mode = modeOf(flags);
  const webPort = Number(flags.port ?? DEFAULT_WEB_PORT);
  if (await listening(webPort)) {
    throw new ControlError(`Port ${webPort} is taken. Pick another: --port <web port>`);
  }
  const origin = `http://127.0.0.1:${webPort}`;
  const args = [
    "-n",
    "10",
    process.execPath,
    "scripts/first-run/start.ts",
    HOME,
    "127.0.0.1",
    String(webPort),
    ...(mode === "replay" ? ["--replay"] : []),
    ...(mode === "real-ai" ? ["--real-home"] : []),
  ];
  const log = NodeFS.openSync(LOG_FILE, "w");
  const child = NodeChildProcess.spawn("nice", args, {
    cwd: ROOT,
    detached: true,
    stdio: ["ignore", log, log],
  });
  child.unref();
  NodeFS.closeSync(log);
  if (child.pid === undefined) throw new ControlError("The copy did not start.");
  const state: CopyState = {
    pid: child.pid,
    checkout: ROOT,
    home: HOME,
    origin,
    mode,
    startedAt: new Date().toISOString(),
  };
  NodeFS.writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`);
  console.error(`Starting a ${mode} copy from ${ROOT} (log: ${LOG_FILE})…`);

  const pairingFile = NodePath.join(HOME, "pairing-path");
  const deadline = Date.now() + UP_TIMEOUT_MS;
  while (!(NodeFS.existsSync(pairingFile) && (await listening(webPort)))) {
    if (!alive(child.pid)) {
      NodeFS.rmSync(STATE_FILE, { force: true });
      throw new ControlError(`The copy stopped while starting. Its log ends with:\n${logTail()}`);
    }
    if (Date.now() > deadline) {
      throw new ControlError(
        `The copy is not up after 5 minutes; it is left running. Log: ${LOG_FILE}`,
      );
    }
    await wait(1000);
  }
  if (mode !== "new-owner") prepareNotes(state);
  console.log(`Up: ${origin} (${mode})`);
  console.log(`Sign in: ${origin}${NodeFS.readFileSync(pairingFile, "utf8").trim()}`);
  if (mode !== "new-owner") console.log(`Notes folder: ${notesFolder(state)}`);
};

const notesFolder = (state: CopyState) => NodePath.join(state.home, "notes");

/** A notes folder with two notes, committed, and added as the copy's project. */
const prepareNotes = (state: CopyState) => {
  const notes = notesFolder(state);
  if (NodeFS.existsSync(NodePath.join(notes, ".majordome"))) return;
  NodeFS.mkdirSync(NodePath.join(notes, ".majordome"), { recursive: true });
  NodeFS.writeFileSync(NodePath.join(notes, ".majordome/config.json"), "{}\n");
  NodeFS.writeFileSync(NodePath.join(notes, "Welcome.md"), "# Welcome\n\nThe first note.\n");
  NodeFS.writeFileSync(
    NodePath.join(notes, "Groceries.md"),
    "# Groceries\n\n- oat milk\n- lemons\n",
  );
  const git = (args: ReadonlyArray<string>) => run("git", args, { cwd: notes });
  git(["init", "-q"]);
  git(["add", "-A"]);
  git([
    "-c",
    "user.name=Control",
    "-c",
    "user.email=control@example.invalid",
    "commit",
    "-qm",
    "Notes to test with",
  ]);
  cli(["project", "add", notes]);
};

const status = () => {
  const state = readState();
  if (state === undefined) {
    console.log("No copy is up.");
    return;
  }
  if (!alive(state.pid)) {
    console.log(`The copy started at ${state.startedAt} has stopped. Log: ${LOG_FILE}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    [
      `Up: ${state.origin} (${state.mode})`,
      `From: ${state.checkout}`,
      `Since: ${state.startedAt}`,
      `Home: ${state.home}`,
      `Log: ${LOG_FILE}`,
    ].join("\n"),
  );
};

const pair = () => {
  const state = requireCopy();
  const result = cli([
    "auth",
    "pairing",
    "create",
    "--base-url",
    state.origin,
    "--ttl",
    "15m",
    "--json",
  ]);
  const issued = JSON.parse(result.stdout) as { pairUrl?: string; pairingUrl?: string };
  const url = issued.pairUrl ?? issued.pairingUrl;
  if (url === undefined) throw new ControlError(`No link in:\n${result.stdout}`);
  console.log(url);
};

const ask = (positionals: ReadonlyArray<string>, flags: Parsed["flags"]) => {
  const state = requireCopy();
  const message = positionals.join(" ").trim();
  if (message === "") throw new ControlError('Say what to ask: vp run control ask "<message>"');
  if (state.mode === "new-owner" && flags.provider === undefined) {
    throw new ControlError("A new-owner copy has no AI. Start a replay or real-ai copy instead.");
  }
  prepareNotes(state);
  const chosen =
    flags.provider !== undefined && flags.model !== undefined
      ? { provider: flags.provider, model: flags.model }
      : defaultModel(state.mode);
  const attachments = NodePath.join(state.home, "userdata", "attachments");
  const before = new Set(NodeFS.existsSync(attachments) ? NodeFS.readdirSync(attachments) : []);
  const result = cli(
    [
      "thread",
      "start",
      notesFolder(state),
      message,
      "--provider",
      chosen.provider,
      "--model",
      chosen.model,
      "--wait",
      "--json",
    ],
    { allowFail: true },
  );
  let parsed: { threadId?: string; status?: string; reply?: string | null } | undefined;
  try {
    parsed = JSON.parse(result.stdout);
  } catch {
    throw new ControlError(`The chat did not run:\n${result.stderr || result.stdout}`);
  }
  console.log(parsed?.reply ?? "(no reply)");
  console.error(`\n[${parsed?.status ?? "unknown"}] thread ${parsed?.threadId ?? "?"}`);
  const pages = (NodeFS.existsSync(attachments) ? NodeFS.readdirSync(attachments) : []).filter(
    (name) => !before.has(name) && name.endsWith("-html.html"),
  );
  for (const page of pages) console.error(`Page shown: ${NodePath.join(attachments, page)}`);
  if (parsed?.status !== "completed") process.exitCode = 1;
};

const request = async (positionals: ReadonlyArray<string>, flags: Parsed["flags"]) => {
  const state = requireCopy();
  const [method, path] = positionals;
  if (method === undefined || path === undefined) {
    throw new ControlError("Usage: vp run control request <METHOD> <path>");
  }
  const token = cli(["auth", "session", "issue", "--ttl", "5m", "--token-only"]).stdout.trim();
  const url = new URL(path, serverOrigin(state));
  const response = await fetch(url, {
    method: method.toUpperCase(),
    headers: {
      authorization: `Bearer ${token}`,
      ...(flags.body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(flags.body === undefined ? {} : { body: flags.body }),
  });
  const text = await response.text();
  console.log(`${response.status} ${url.pathname}`);
  console.log(text);
  const wantedStatus = flags.status === undefined ? undefined : Number(flags.status);
  if (wantedStatus !== undefined ? response.status !== wantedStatus : !response.ok) {
    process.exitCode = 1;
  }
  if (flags.contains !== undefined && !text.includes(flags.contains)) {
    console.error(`The answer does not contain "${flags.contains}".`);
    process.exitCode = 1;
  }
};

const latestReleaseTag = () =>
  run("git", ["describe", "--tags", "--abbrev=0", "--match", "v*", "origin/main"], {
    allowFail: true,
  }).stdout.trim();

const flyApps = () => {
  if (!onPath("flyctl")) return [];
  const result = run("flyctl", ["apps", "list", "--json"], { allowFail: true });
  try {
    return (JSON.parse(result.stdout) as Array<{ Name?: string; name?: string }>)
      .map((app) => app.Name ?? app.name ?? "")
      .filter((name) => name.startsWith("majordome-"));
  } catch {
    return [];
  }
};

const reportedVersion = async (url: string) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return null;
    const { serverVersion } = (await response.json()) as { serverVersion?: string };
    return serverVersion ?? null;
  } catch {
    return null;
  }
};

const health = async (positionals: ReadonlyArray<string>, flags: Parsed["flags"]) => {
  const wanted = flags.version ?? latestReleaseTag();
  if (wanted === "") throw new ControlError("No release tag found. Pass --version <v>.");
  const targets = positionals.length > 0 ? positionals : [LIVE_INSTALL_ORIGIN, ...flyApps()];
  const rows = await Promise.all(
    targets.map(async (target) => ({
      target,
      reported: await reportedVersion(healthUrl(target)),
    })),
  );
  console.log(`Wanted: ${wanted}`);
  for (const { target, reported } of rows) {
    const mark = sameVersion(reported, wanted) ? "ok  " : "OFF ";
    console.log(`${mark}  ${target}: ${reported ?? "no answer"}`);
  }
  if (rows.some(({ reported }) => !sameVersion(reported, wanted))) process.exitCode = 1;
};

const down = async (flags: Parsed["flags"]) => {
  const state = readState();
  if (state === undefined) {
    console.log("No copy is up.");
    return;
  }
  if (alive(state.pid)) {
    // The copy was started as its own process group: this stops it and only it.
    process.kill(-state.pid, "SIGTERM");
    const deadline = Date.now() + 20_000;
    while (alive(state.pid) && Date.now() < deadline) await wait(250);
    if (alive(state.pid)) process.kill(-state.pid, "SIGKILL");
  }
  NodeFS.rmSync(STATE_FILE, { force: true });
  if (!flags.keep) {
    // What Majordome installs to run Gemini is left read-only, folders included.
    run("chmod", ["-R", "u+w", state.home], { allowFail: true });
    NodeFS.rmSync(state.home, { recursive: true, force: true });
    NodeFS.rmSync(
      NodePath.join(NodeOS.homedir(), ".claude/projects", claudeProjectFolder(notesFolder(state))),
      { recursive: true, force: true },
    );
  }
  console.log(flags.keep ? `Stopped. Files kept in ${state.home}` : "Stopped and cleaned up.");
};

const main = async (argv: ReadonlyArray<string>) => {
  const { command, positionals, flags } = parse(argv);
  switch (command) {
    case "doctor":
      return doctor();
    case "up":
      return up(flags);
    case "status":
      return status();
    case "pair":
      return pair();
    case "ask":
      return ask(positionals, flags);
    case "request":
      return request(positionals, flags);
    case "health":
      return health(positionals, flags);
    case "down":
      return down(flags);
    case "help":
      console.log(HELP);
      return;
    default:
      throw new ControlError(`No command "${command}".\n\n${HELP}`);
  }
};

if (import.meta.main) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof ControlError ? error.message : error);
    process.exitCode = 1;
  });
}
