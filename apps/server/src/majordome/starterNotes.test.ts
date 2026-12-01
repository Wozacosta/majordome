import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";

import { collectStarterNotes } from "../../scripts/starter-notes.ts";
import * as ServerConfig from "../config.ts";
import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";
import starter from "./starterNotes.json" with { type: "json" };
import { isTooBroadForNotes, refreshStarterFiles, setUpNotesFolder } from "./starterNotes.ts";
import { readVaultBrainId } from "./vaultBrainId.ts";
import { readVaultLayout } from "./vaultConfig.ts";
import { gitIn } from "./vaultTestRepos.ts";

/** The recap skill as Majordome shipped it until 2026-12-01. */
const OLD_RECAP =
  '---\nname: recap\ndescription: End-of-session capture. Distills the conversation into a structured note and saves it to the best-matching folder in the brain. Use when the user says "recap", "save this session", "write this down", or is wrapping up.\n---\n\nWrite a short note covering:\n- What we figured out or decided\n- Anything the user should remember later\n- What\'s still open or needs follow-up\n\nName the file with today\'s date and a slug: `YYYY-MM-DD-[topic].md`\n\nSave to the folder that fits best:\n- Work on a specific project → projects/[name]/\n- General research or learning → refs/\n- Nothing specific → daily/ alongside today\'s note\n\nAfter saving, scan memory.md. If this session revealed something new about\nhow the user works or what they care about, append a line under Patterns.\n';

const testLayer = GitVcsDriver.layer.pipe(
  Layer.provideMerge(ServerConfig.layerTest(process.cwd(), { prefix: "majordome-starter-" })),
  Layer.provideMerge(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
);

it.layer(testLayer)("starter notes", (it) => {
  it.effect("matches obrain; run `vp run starter-notes:sync` in apps/server", () =>
    Effect.gen(function* () {
      const path = yield* Path.Path;
      const obrain = path.join(import.meta.dirname, "../../../../packages/obrain");
      assert.deepStrictEqual(
        starter,
        yield* Effect.promise(() => collectStarterNotes(obrain, starter)),
      );
    }),
  );

  it.effect("makes an empty folder a notes folder with a first commit", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const parent = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-starter-" });
      const root = `${parent}/Majordome`;

      const { added } = yield* setUpNotesFolder(root);

      assert.deepStrictEqual(Option.getOrThrow(yield* readVaultLayout(root)), {
        memory: "memory.md",
        me: "me.md",
        dailyFolder: "daily",
        inboxFolder: "drop",
        projectsFolder: "projects",
      });
      assert.isTrue(yield* fs.exists(`${root}/.claude/skills/morning/SKILL.md`));
      assert.strictEqual(yield* fs.readFileString(`${root}/CLAUDE.md`), "@AGENTS.md\n");
      assert.isNotNull(yield* readVaultBrainId(root));
      assert.strictEqual(yield* gitIn(root, ["status", "--porcelain"]), "");
      assert.deepStrictEqual(
        (yield* gitIn(root, ["ls-files"])).split("\n").toSorted(),
        added.toSorted(),
      );
    }),
  );

  it.effect("starts the note about the owner with what they said at setup", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const parent = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-starter-" });
      const root = `${parent}/Majordome`;

      const { added } = yield* setUpNotesFolder(root, {
        name: "  Ana\nCosta ",
        language: "fr-FR",
        timeZone: "Europe/Lisbon",
      });

      assert.include(added, "me.md");
      const me = yield* fs.readFileString(`${root}/me.md`);
      assert.include(
        me,
        "## Me\n- Name: Ana Costa\n- Language: French (France)\n- Time zone: Europe/Lisbon\n\n## Contact\n\n## Work\n",
      );
      assert.include(
        me,
        "## Identity documents\n\n## Money\n\n## Household\n\n## Emergency contact\n",
      );
      assert.include(me, "kept encrypted in Passwords and keys");
      // Majordome asks for the owner itself, so obrain's own setup command is not part of it.
      assert.isFalse(yield* fs.exists(`${root}/.agents/skills/brain-setup`));
      const instructions = yield* fs.readFileString(`${root}/AGENTS.md`);
      assert.notInclude(instructions, "brain-setup");
      assert.include(instructions, "are in me.md");

      // A second setup, as when the folder is picked again, keeps what the note has become.
      yield* fs.writeFileString(`${root}/me.md`, `${me}\n- Phone: +351 900 000 001\n`);
      yield* setUpNotesFolder(root, { name: "Someone else" });
      assert.include(yield* fs.readFileString(`${root}/me.md`), "- Name: Ana Costa");
    }),
  );

  it.effect("keeps what a folder already holds and leaves its notes uncommitted", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const root = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-starter-" });
      yield* fs.writeFileString(`${root}/CLAUDE.md`, "My own instructions\n");
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes tea\n");
      yield* fs.writeFileString(`${root}/journal.md`, "Dear diary\n");

      const first = yield* setUpNotesFolder(root);
      const second = yield* setUpNotesFolder(root);

      assert.strictEqual(yield* fs.readFileString(`${root}/CLAUDE.md`), "My own instructions\n");
      assert.strictEqual(yield* fs.readFileString(`${root}/memory.md`), "- Likes tea\n");
      assert.isFalse(yield* fs.exists(`${root}/AGENTS.md`));
      assert.notInclude(first.added, "memory.md");
      assert.deepStrictEqual(second.added, []);
      assert.strictEqual(
        yield* gitIn(root, ["status", "--porcelain"]),
        "?? CLAUDE.md\n?? journal.md\n?? memory.md",
      );
    }),
  );

  it.effect("brings untouched built-in skills up to date and keeps edited ones", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const parent = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-starter-" });
      const root = `${parent}/Majordome`;
      yield* setUpNotesFolder(root);
      const skill = (name: string) => `${root}/.agents/skills/${name}/SKILL.md`;
      const editedTodo = `${starter.skills.todo}\n- Ana Costa's list comes first.\n`;
      yield* fs.writeFileString(skill("recap"), OLD_RECAP);
      yield* fs.writeFileString(skill("todo"), editedTodo);
      yield* gitIn(root, ["add", "--all"]);
      // CI has no git identity of its own.
      yield* gitIn(root, [
        "-c",
        "user.name=Owner",
        "-c",
        "user.email=owner@example.com",
        "-c",
        "commit.gpgsign=false",
        "commit",
        "--quiet",
        "-m",
        "Your edits",
      ]);

      assert.deepStrictEqual(yield* refreshStarterFiles(root), [".agents/skills/recap/SKILL.md"]);

      assert.strictEqual(yield* fs.readFileString(skill("recap")), starter.skills.recap);
      assert.strictEqual(yield* fs.readFileString(skill("todo")), editedTodo);
      assert.strictEqual(yield* gitIn(root, ["status", "--porcelain"]), "");
      assert.strictEqual(
        yield* gitIn(root, ["log", "-1", "--format=%s"]),
        "Updated the built-in skills",
      );
      assert.deepStrictEqual(yield* refreshStarterFiles(root), []);
    }),
  );

  it.effect("refuses a folder inside another repository", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const repo = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-starter-" });
      yield* gitIn(repo, ["init", "--quiet", "-b", "main"]);

      const error = yield* setUpNotesFolder(`${repo}/notes`).pipe(Effect.flip);

      assert.strictEqual(error._tag, "NotesFolderError");
      assert.isFalse(yield* fs.exists(`${repo}/notes/.majordome`));
    }),
  );

  it.effect("calls the home folder, its parents and its shared folders too broad", () =>
    Effect.gen(function* () {
      const path = yield* Path.Path;
      const broad = (folder: string) => isTooBroadForNotes({ folder, home: "/Users/sam", path });
      assert.deepStrictEqual(
        ["/", "/Users", "/Users/sam", "/Users/sam/Documents", "/Users/sam/Documents/"].map(broad),
        [true, true, true, true, true],
      );
      assert.deepStrictEqual(
        ["/Users/sam/Majordome", "/Users/sam/Documents/Notes", "/Volumes/Disk/notes"].map(broad),
        [false, false, false],
      );
    }),
  );
});
