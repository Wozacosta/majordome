#!/usr/bin/env node
// AGENTS.md is loaded into every agent session, so it stays a map: at most 20 lines, and every
// page it names exists. Rules go in docs/principles, guidance in docs/contributing.
import * as NodeFS from "node:fs";

const MAX_LINES = 20;
const text = NodeFS.readFileSync("AGENTS.md", "utf8");
const lines = text.trimEnd().split("\n").length;
const problems = [];
if (lines > MAX_LINES) {
  problems.push(
    `AGENTS.md has ${lines} lines; the cap is ${MAX_LINES}. Put the new text in a page under docs/principles or docs/contributing and link to it.`,
  );
}
for (const [, target] of text.matchAll(/\]\((?!https?:)([^)#\s]+)(?:#[^)]*)?\)/g)) {
  if (!NodeFS.existsSync(target))
    problems.push(`AGENTS.md links to ${target}, which does not exist.`);
}
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
