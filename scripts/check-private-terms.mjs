#!/usr/bin/env node
// Refuses the owner's personal details. The terms never live in the repository: they come from
// ~/.majordome/private-terms.txt or the MAJORDOME_PRIVATE_TERMS secret, and without either this
// does nothing. --staged (pre-commit), --message <file> (commit-msg), --tree (CI).
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";

const messageAt = process.argv.indexOf("--message");
const mode = process.argv.includes("--tree") ? "tree" : messageAt > -1 ? "message" : "staged";
const file =
  process.env.MAJORDOME_PRIVATE_TERMS_FILE ??
  NodePath.join(NodeOS.homedir(), ".majordome", "private-terms.txt");
const source =
  process.env.MAJORDOME_PRIVATE_TERMS ??
  (NodeFS.existsSync(file) ? NodeFS.readFileSync(file, "utf8") : "");
// Hyphens, underscores and runs of spaces read alike, so "my-folder" also catches "My Folder".
const normalize = (text) => text.toLowerCase().replace(/[-_\s]+/g, " ");
const terms = source
  .split("\n")
  .map((term) => normalize(term.trim()))
  .filter((term) => term.length >= 4 && !term.startsWith("#"));
if (terms.length === 0) process.exit(0);

const git = (args) =>
  NodeChildProcess.execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const masked = (term) => `${term.slice(0, 2)}${"…".padEnd(Math.min(term.length - 2, 6), "…")}`;
const hits = [];

const scan = (path, lineNumber, text) => {
  const lower = normalize(text);
  for (const term of terms)
    if (lower.includes(term)) hits.push(`${path}:${lineNumber}  ${masked(term)}`);
};

const checkIdentity = (label, ident) => scan(label, 1, ident.replace(/^.*<|>.*$/g, ""));
if (mode === "staged") {
  checkIdentity("commit author", git(["var", "GIT_AUTHOR_IDENT"]));
  checkIdentity("committer", git(["var", "GIT_COMMITTER_IDENT"]));
  let path = "";
  let line = 0;
  for (const row of git(["diff", "--cached", "-U0", "--no-color", "--diff-filter=ACMR"]).split(
    "\n",
  )) {
    if (row.startsWith("+++ b/")) path = row.slice(6);
    else if (row.startsWith("@@")) line = Number(/\+(\d+)/.exec(row)?.[1] ?? 0);
    else if (row.startsWith("+") && !row.startsWith("+++")) scan(path, line++, row.slice(1));
  }
} else if (mode === "message") {
  const message = process.argv[messageAt + 1];
  if (message && NodeFS.existsSync(message)) {
    NodeFS.readFileSync(message, "utf8")
      .split("\n")
      .forEach((row, index) => scan("commit message", index + 1, row));
  }
} else {
  checkIdentity("last commit author", git(["log", "-1", "--format=%ae"]));
  checkIdentity("last committer", git(["log", "-1", "--format=%ce"]));
  for (const path of git(["ls-files", "-z", "--", ".", ":!.repos"]).split("\0").filter(Boolean)) {
    let text;
    try {
      text = NodeFS.readFileSync(path, "utf8");
    } catch {
      continue;
    }
    if (text.includes("\0")) continue;
    text.split("\n").forEach((row, index) => scan(path, index + 1, row));
  }
}

if (hits.length > 0) {
  console.error(
    [
      "The owner's personal details are not allowed in this repository (shown by their first two characters):",
      ...hits.slice(0, 40).map((hit) => `  ${hit}`),
      "Use invented examples instead (Ana Costa, example.com, a made-up date). See docs/principles/invented-details-only.md.",
    ].join("\n"),
  );
  process.exit(1);
}
