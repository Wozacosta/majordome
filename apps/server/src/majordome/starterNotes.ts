/**
 * Turns a folder into a notes folder Majordome can use, adding only what is missing, so notes
 * already there stay. The starter content comes from obrain (`vp run starter-notes:sync`);
 * `refreshStarterFiles` updates what an older version wrote and nobody edited since.
 */

// @effect-diagnostics-next-line nodeBuiltinImport:off -- A synchronous digest matches obrain's hashes.
import * as NodeCrypto from "node:crypto";

import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";
import { ME_DEFAULT_PATH, type MeAbout, meTemplate } from "./meNote.ts";
import { SKILLS_DIR } from "./skillsGuide.ts";
import starter from "./starterNotes.json" with { type: "json" };
import { identityEnv, ownerIdentity } from "./vaultAutosave.ts";
import { VAULT_CONFIG_DIRNAME, withWelcomePending } from "./vaultConfig.ts";

const SETUP_SUBJECT = "Set up for Majordome";
const REFRESH_SUBJECT = "Updated the built-in skills";
/** Claude Code reads skills from here; the link keeps one copy for every agent. */
const CLAUDE_SKILLS_LINK = ".claude/skills";
/** Folders that hold far more than notes; saving all of one as notes would be a mistake. */
const SHARED_HOME_FOLDERS = [
  "Applications",
  "Desktop",
  "Documents",
  "Downloads",
  "Library",
  "Movies",
  "Music",
  "Pictures",
  "Public",
];

export class NotesFolderError extends Schema.TaggedError<NotesFolderError>()("NotesFolderError", {
  reason: Schema.Literal("inside-another-project"),
}) {}

/** True for a folder too broad to be notes: the home folder, one above it, or one of its shared folders. */
export function isTooBroadForNotes(input: {
  readonly folder: string;
  readonly home: string;
  readonly path: Path.Path;
}) {
  const { path } = input;
  const folder = path.resolve(input.folder);
  const home = path.resolve(input.home);
  const fromFolderToHome = path.relative(folder, home);
  if (fromFolderToHome === "" || !fromFolderToHome.startsWith("..")) return true;
  return SHARED_HOME_FOLDERS.some((name) => path.join(home, name) === folder);
}

export const setUpNotesFolder = Effect.fn("majordome.setUpNotesFolder")(function* (
  root: string,
  about?: MeAbout,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const git = yield* GitVcsDriver.GitVcsDriver;
  const exists = (relative: string) =>
    fileSystem.exists(path.join(root, relative)).pipe(Effect.orElseSucceed(() => false));
  const added: Array<string> = [];
  const writeIfMissing = Effect.fn("majordome.setUpNotesFolder.write")(function* (
    relative: string,
    content: string,
  ) {
    if (yield* exists(relative)) return;
    const file = path.join(root, relative);
    yield* fileSystem.makeDirectory(path.dirname(file), { recursive: true });
    yield* fileSystem.writeFileString(file, content);
    added.push(relative);
  });

  yield* fileSystem.makeDirectory(root, { recursive: true });
  const inside = yield* git.execute({
    operation: "majordome.setUpNotesFolder",
    cwd: root,
    args: ["rev-parse", "--show-prefix"],
    allowNonZeroExit: true,
  });
  // A folder inside someone's repository would have its notes committed to that repository.
  if (inside.exitCode === 0 && inside.stdout.trim() !== "") {
    return yield* new NotesFolderError({ reason: "inside-another-project" });
  }

  for (const folder of starter.folders) {
    yield* fileSystem.makeDirectory(path.join(root, folder), { recursive: true });
  }
  yield* writeIfMissing(starter.memoryFile, starter.memory);
  // A folder Majordome is meeting for the first time: its owner is welcomed once, on any device.
  yield* writeIfMissing(
    `${VAULT_CONFIG_DIRNAME}/config.json`,
    yield* withWelcomePending(starter.config),
  );
  yield* writeIfMissing(ME_DEFAULT_PATH, meTemplate(about));
  // Instructions the owner already wrote, under either name, stay theirs.
  if (!(yield* exists("AGENTS.md")) && !(yield* exists("CLAUDE.md"))) {
    yield* writeIfMissing("AGENTS.md", starter.instructions);
  }
  if (yield* exists("AGENTS.md")) yield* writeIfMissing("CLAUDE.md", starter.instructionsImport);
  for (const [name, skill] of Object.entries(starter.skills)) {
    yield* writeIfMissing(`${SKILLS_DIR}/${name}/SKILL.md`, skill);
  }
  if (!(yield* exists(CLAUDE_SKILLS_LINK))) {
    const link = path.join(root, CLAUDE_SKILLS_LINK);
    yield* fileSystem.makeDirectory(path.dirname(link), { recursive: true });
    const linked = yield* fileSystem.symlink(path.join("..", SKILLS_DIR), link).pipe(
      Effect.as(true),
      // Without links (some Windows setups) Claude Code still finds the skills through AGENTS.md.
      Effect.orElseSucceed(() => false),
    );
    if (linked) added.push(CLAUDE_SKILLS_LINK);
  }

  if (inside.exitCode !== 0) {
    yield* git.execute({
      operation: "majordome.setUpNotesFolder",
      cwd: root,
      args: ["init", "--quiet", "-b", "main"],
    });
  }
  if (added.length > 0) {
    const env = identityEnv(yield* ownerIdentity(root));
    const run = (args: ReadonlyArray<string>) =>
      git.execute({ operation: "majordome.setUpNotesFolder", cwd: root, args, env });
    yield* run(["add", "--", ...added]);
    // Only what was added here: notes already in the folder are saved later, after the secret scan.
    yield* run([
      "-c",
      "commit.gpgsign=false",
      "commit",
      "--quiet",
      "--message",
      SETUP_SUBJECT,
      "--",
      ...added,
    ]);
  }
  return { added };
});

const RETIRED: ReadonlySet<string> = new Set(starter.retired);
const starterHash = (text: string) => NodeCrypto.createHash("sha256").update(text).digest("hex");

/**
 * Brings the built-in skills and `AGENTS.md` up to date where the folder still has them exactly
 * as an earlier version wrote them, and commits that. Anything the owner edited, removed or
 * wrote themselves stays as it is.
 */
export const refreshStarterFiles = Effect.fn("majordome.refreshStarterFiles")(function* (
  root: string,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const git = yield* GitVcsDriver.GitVcsDriver;
  // Older folders have a real `.claude/skills` folder, which Claude Code reads instead.
  const claudeSkillsIsCopy = Option.isNone(
    yield* fileSystem.readLink(path.join(root, CLAUDE_SKILLS_LINK)).pipe(Effect.option),
  );
  const wanted: Array<readonly [string, string]> = [["AGENTS.md", starter.instructions]];
  for (const [name, text] of Object.entries(starter.skills)) {
    wanted.push([`${SKILLS_DIR}/${name}/SKILL.md`, text]);
    if (claudeSkillsIsCopy) wanted.push([`${CLAUDE_SKILLS_LINK}/${name}/SKILL.md`, text]);
  }

  const updated: Array<string> = [];
  for (const [relative, text] of wanted) {
    const file = path.join(root, relative);
    const current = yield* fileSystem.readFileString(file).pipe(Effect.option);
    if (Option.isNone(current) || !RETIRED.has(starterHash(current.value))) continue;
    yield* fileSystem.writeFileString(file, text);
    updated.push(relative);
  }
  if (updated.length === 0) return updated;

  const run = (args: ReadonlyArray<string>, allowNonZeroExit = false) =>
    git.execute({ operation: "majordome.refreshStarterFiles", cwd: root, args, allowNonZeroExit });
  if ((yield* run(["rev-parse", "--is-inside-work-tree"], true)).exitCode !== 0) return updated;
  const env = identityEnv(yield* ownerIdentity(root));
  const commit = (args: ReadonlyArray<string>) =>
    git.execute({ operation: "majordome.refreshStarterFiles", cwd: root, args, env });
  yield* commit(["add", "--", ...updated]);
  yield* commit([
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--quiet",
    "--message",
    REFRESH_SUBJECT,
    "--",
    ...updated,
  ]);
  return updated;
});
