// @effect-diagnostics nodeBuiltinImport:off - standalone generation uses synchronous Node I/O.
import * as NodeCrypto from "node:crypto";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

import { ME_HEADINGS } from "../src/majordome/meNote.ts";

/** obrain's own onboarding: it opens Obsidian and rewrites AGENTS.md, which the app does itself. */
const LEFT_OUT_SKILL = "brain-setup";

const starterHash = (text: string) => NodeCrypto.createHash("sha256").update(text).digest("hex");

/** obrain's instructions as Majordome ships them: without the setup command. */
function majordomeInstructions(template: string): string {
  const setupLine = template.split("\n").find((line) => line.startsWith(`- /${LEFT_OUT_SKILL}`));
  if (setupLine === undefined) {
    throw new Error(`obrain's AGENTS.md no longer lists /${LEFT_OUT_SKILL}`);
  }
  return template.replace(`${setupLine}\n`, "");
}

/** Fails when obrain's note about the owner has other headings than Majordome reads. */
function checkMeHeadings(template: string) {
  const headings = [...template.matchAll(/^## (.+)$/gm)].map((match) => match[1]!.trim());
  if (headings.join("\n") !== ME_HEADINGS.join("\n")) {
    throw new Error(
      `obrain's me.md has the headings ${headings.join(", ")}, not ${ME_HEADINGS.join(", ")}`,
    );
  }
}

/** What an earlier version of the starter notes shipped, as far as `retired` needs it. */
interface PreviousStarterNotes {
  readonly instructions: string;
  readonly skills: Readonly<Record<string, string>>;
  readonly retired?: ReadonlyArray<string>;
}

/**
 * What a new notes folder starts with: obrain's, less what Majordome does itself. `retired` holds
 * the hashes of every skill and AGENTS.md text an earlier version shipped, so a folder that still
 * has one untouched gets the new text (`refreshStarterFiles`).
 */
export async function collectStarterNotes(obrainRoot: string, previous?: PreviousStarterNotes) {
  const read = (...parts: ReadonlyArray<string>) =>
    NodeFS.readFileSync(NodePath.join(obrainRoot, ...parts), "utf8");
  const brain: {
    readonly FOLDERS: ReadonlyArray<string>;
    readonly IMPORT_STUB: string;
    readonly MAJORDOME_CONFIG: { readonly memory: string };
    readonly skillNames: () => ReadonlyArray<string>;
  } = await import(NodeURL.pathToFileURL(NodePath.join(obrainRoot, "lib", "brain.mjs")).href);
  checkMeHeadings(read("templates", "me.md"));
  const instructions = majordomeInstructions(read("templates", "AGENTS.md"));
  const skills = Object.fromEntries(
    brain
      .skillNames()
      .filter((name) => name !== LEFT_OUT_SKILL)
      .map((name) => [name, read("skills", name, "SKILL.md")]),
  );
  const current = new Set([instructions, ...Object.values(skills)].map(starterHash));
  const retired = new Set(previous?.retired ?? []);
  if (previous !== undefined) {
    for (const text of [previous.instructions, ...Object.values(previous.skills)]) {
      retired.add(starterHash(text));
    }
  }
  return {
    folders: brain.FOLDERS,
    instructions,
    instructionsImport: brain.IMPORT_STUB,
    memoryFile: brain.MAJORDOME_CONFIG.memory,
    memory: read("templates", "memory.md"),
    config: `${JSON.stringify(brain.MAJORDOME_CONFIG, null, 2)}\n`,
    skills,
    retired: [...retired].filter((hash) => !current.has(hash)).toSorted(),
  };
}
