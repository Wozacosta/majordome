#!/usr/bin/env node
// Keeps the contributor docs honest. AGENTS.md is loaded into every agent session, so it stays a
// map; the decisions keep unique numbers and a generated list, so two threads adding one at the
// same time cannot both land; and every link in these pages leads somewhere.
// `node scripts/check-docs-map.mjs --write` rewrites the list of decisions.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const MAX_LINES = 20;
const MAX_BYTES = 2600;
const DECISIONS = "docs/decisions";
const PRINCIPLES = "docs/principles";
const START = "<!-- decisions:start (written by scripts/check-docs-map.mjs --write) -->";
const END = "<!-- decisions:end -->";

const write = process.argv.includes("--write");
const problems = [];
const read = (path) => NodeFS.readFileSync(path, "utf8");
const heading = (text) => /^# (.+)$/m.exec(text)?.[1] ?? "";

const agents = read("AGENTS.md");
const lines = agents.trimEnd().split("\n").length;
const bytes = Buffer.byteLength(agents);
if (lines > MAX_LINES || bytes > MAX_BYTES) {
  problems.push(
    `AGENTS.md has ${lines} lines and ${bytes} bytes; the cap is ${MAX_LINES} lines and ${MAX_BYTES} bytes. Put the new text in a page under ${PRINCIPLES} or docs/contributing and link to it.`,
  );
}

// A rule in the map carries the name of its page, so the two cannot drift apart unnoticed.
for (const [, name, page] of agents.matchAll(
  /^- \*\*([^*]+)\*\*.*\]\((docs\/principles\/[^)#]+)\)/gm,
)) {
  const title = NodeFS.existsSync(page) ? heading(read(page)) : "";
  if (name.replace(/[.:,]$/, "") !== title) {
    problems.push(`AGENTS.md calls a rule "${name}" but ${page} is titled "${title}".`);
  }
}
const principlesIndex = read(`${PRINCIPLES}/README.md`);
for (const file of NodeFS.readdirSync(PRINCIPLES)) {
  if (file !== "README.md" && !principlesIndex.includes(`(./${file})`)) {
    problems.push(`${PRINCIPLES}/${file} is missing from ${PRINCIPLES}/README.md.`);
  }
}

const decisions = [];
const seen = new Map();
for (const file of NodeFS.readdirSync(DECISIONS).toSorted()) {
  const number = /^(\d{4})-[a-z0-9-]+\.md$/.exec(file)?.[1];
  if (!number || number === "0000") continue;
  const text = read(`${DECISIONS}/${file}`);
  const title = heading(text);
  const area = /^- \*\*Area:\*\* (.+)$/m.exec(text)?.[1];
  if (!title.startsWith(`${number}: `)) {
    problems.push(`${DECISIONS}/${file} must start with "# ${number}: <title>".`);
  }
  if (
    !/^- \*\*Status:\*\* \S/m.test(text) ||
    !/^- \*\*Date:\*\* \d{4}-\d\d-\d\d(, changed \d{4}-\d\d-\d\d)?$/m.test(text)
  ) {
    problems.push(`${DECISIONS}/${file} needs a Status line and a Date line (YYYY-MM-DD).`);
  }
  if (!area) problems.push(`${DECISIONS}/${file} needs an "- **Area:** <area>" line.`);
  if (seen.has(number)) {
    problems.push(
      `Two decisions are numbered ${number}: ${seen.get(number)} and ${file}. Give yours the next free number.`,
    );
  }
  seen.set(number, file);
  // A decision the code no longer follows says so in its status, and the list shows it.
  const toConfirm = /^- \*\*Status:\*\* to confirm/m.test(text);
  decisions.push({ file, title, area: area ?? "Other", toConfirm });
}
const areas = [...new Set(decisions.map((decision) => decision.area))];
const list = areas
  .map((area) =>
    [
      `### ${area}`,
      "",
      ...decisions
        .filter((decision) => decision.area === area)
        .map(
          (decision) =>
            `- [${decision.title}](./${decision.file})${decision.toConfirm ? " (to confirm)" : ""}`,
        ),
    ].join("\n"),
  )
  .join("\n\n");
const indexPath = `${DECISIONS}/README.md`;
const index = read(indexPath);
const from = index.indexOf(START);
const to = index.indexOf(END);
if (from < 0 || to < from) {
  problems.push(`${indexPath} lost its "${START}" and "${END}" markers.`);
} else {
  const next = `${index.slice(0, from)}${START}\n\n${list}\n\n${index.slice(to)}`;
  if (next !== index && write) NodeFS.writeFileSync(indexPath, next);
  if (next !== index && !write) {
    problems.push(
      `${indexPath} does not list the decisions as they are. Run: node scripts/check-docs-map.mjs --write`,
    );
  }
}

const anchor = (title) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\- _]/gu, "")
    .replace(/ /g, "-");
const anchorsOf = (path) =>
  [...read(path).matchAll(/^#+ (.+)$/gm)].map(([, title]) => anchor(title));
const pages = ["AGENTS.md"];
for (const folder of [PRINCIPLES, "docs/contributing", DECISIONS, `${DECISIONS}/historical`]) {
  for (const file of NodeFS.readdirSync(folder)) {
    if (file.endsWith(".md") && file !== "0000-template.md") pages.push(`${folder}/${file}`);
  }
}
for (const page of pages) {
  for (const [, target, hash] of read(page).matchAll(
    /\]\((?!https?:|mailto:|app:)([^)#\s]*)(?:#([^)\s]*))?\)/g,
  )) {
    const path = target ? NodePath.join(NodePath.dirname(page), target) : page;
    if (!NodeFS.existsSync(path)) {
      problems.push(`${page} links to ${target}, which does not exist.`);
    } else if (hash && path.endsWith(".md") && !anchorsOf(path).includes(hash)) {
      problems.push(`${page} links to ${target}#${hash}, a heading that does not exist.`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
