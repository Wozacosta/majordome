// Writes the pages of majord.me that come from Markdown in this repository: the guides
// (docs/user), What's new (CHANGELOG.md) and sitemap.xml. Vercel runs it before publishing
// site/ (see site/vercel.json); the pages it writes are not in git.
//
//   node scripts/site-pages.mjs
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

const { execFileSync } = NodeChildProcess;
const { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = NodeFS;
const { tmpdir } = NodeOS;
const { dirname, join, posix } = NodePath;
const { fileURLToPath, pathToFileURL } = NodeURL;

const MARKED_VERSION = "17.0.1";
const ORIGIN = "https://majord.me";
const SOURCE = "https://github.com/Wozacosta/majordome/blob/main";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const site = join(root, "site");

// The guides that describe Majordome as it ships, in the order the list shows them. docs/user
// also holds upstream T3 Code's guides for things Majordome hides; those stay on GitHub.
const GUIDES = [
  "memory",
  "about-you",
  "key-facts",
  "routines",
  "reading-list",
  "notes-search",
  "private-documents",
  "skills",
  "voice-input",
  "connect-apps",
  "secrets",
  "assistant-settings",
  "phone-and-notifications",
  "always-on-server",
  "account",
  "backup",
  "overview",
];

// The hand-written pages a search engine should list. The rest are flows (sign in, pay, admin).
const STATIC_PAGES = ["/", "/get", "/own-server", "/trust", "/privacy", "/terms"];

// The site has no package.json, so the one library this needs is fetched beside the build.
async function loadMarked() {
  const home = join(tmpdir(), `majordome-site-marked-${MARKED_VERSION}`);
  const entry = join(home, "node_modules", "marked", "lib", "marked.esm.js");
  if (!existsSync(entry)) {
    mkdirSync(home, { recursive: true });
    execFileSync(
      "npm",
      [
        "install",
        "--prefix",
        home,
        "--no-save",
        "--no-audit",
        "--no-fund",
        "--ignore-scripts",
        `marked@${MARKED_VERSION}`,
      ],
      { stdio: ["ignore", "ignore", "inherit"] },
    );
  }
  return import(pathToFileURL(entry).href);
}

const escapeHtml = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** The anchor GitHub gives a heading, so links written for GitHub land in the same place here. */
const slugOf = (text) =>
  text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");

/** Where a link written inside `from` (a path in the repository) leads on the site. */
function resolveLink(href, from) {
  if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) return href;
  const [path, fragment] = href.split("#");
  const target = posix.normalize(posix.join(posix.dirname(from), path));
  const anchor = fragment ? `#${fragment}` : "";
  const guide = /^docs\/user\/([a-z0-9-]+)\.md$/.exec(target)?.[1];
  if (guide && GUIDES.includes(guide)) return `/guides/${guide}${anchor}`;
  if (target === "CHANGELOG.md") return `/changelog${anchor}`;
  return `${SOURCE}/${target}${anchor}`;
}

function makeRenderer({ Marked }, from) {
  const seen = new Map();
  return new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const base = slugOf(html);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count}`;
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const titled = title ? ` title="${escapeHtml(title)}"` : "";
        return `<a href="${escapeHtml(resolveLink(href, from))}"${titled}>${text}</a>`;
      },
      table(token) {
        const cell = (tag) => (c) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        const head = `<tr>${token.header.map(cell("th")).join("")}</tr>`;
        const rows = token.rows.map((row) => `<tr>${row.map(cell("td")).join("")}</tr>`).join("\n");
        return `<div class="table"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });
}

/** Splits a document into its first heading, its first paragraph as plain text, and the rest. */
function readDocument(markdown) {
  const title = /^# (.+)$/m.exec(markdown)?.[1].trim() ?? "";
  const body = markdown.replace(/^# .+$/m, "").trim();
  const firstParagraph = body.split(/\n\s*\n/).find((block) => /^[A-Za-z*`[]/.test(block)) ?? "";
  const plain = firstParagraph
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<(https?:[^>]+)>/g, "$1")
    .replace(/[*`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return { title, body, summary: plain };
}

/** One or two whole sentences, short enough for a search result. */
function shorten(text, limit = 170) {
  if (text.length <= limit) return text;
  // A full stop inside a file name ("memory.md") does not end a sentence.
  const sentences = text.match(/.+?[.!?](\s+(?=[A-Z"])|$)/g) ?? [];
  let kept = "";
  for (const sentence of sentences) {
    if ((kept + sentence).length > limit) break;
    kept += sentence;
  }
  return (kept || `${text.slice(0, limit - 1).replace(/\s+\S*$/, "")}…`).trim();
}

const STYLE = `
      :root {
        --bg: #f4efe6;
        --surface: #fbf8f2;
        --ink: #14161c;
        --muted: #5d5f66;
        --line: #14161c1f;
        --serif: "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
        --sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        --mono: ui-monospace, SFMono-Regular, Menlo, monospace;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --bg: #14161c;
          --surface: #1c1f27;
          --ink: #f4efe6;
          --muted: #a9a59c;
          --line: #f4efe624;
        }
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font: 17px/1.6 var(--sans);
        -webkit-font-smoothing: antialiased;
      }
      main {
        max-width: 42rem;
        margin: 0 auto;
        padding: 40px 20px 64px;
      }
      header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px 20px;
        margin-bottom: 40px;
      }
      header nav {
        display: flex;
        gap: 20px;
        font-size: 0.95rem;
      }
      header nav a {
        color: var(--muted);
        text-decoration: none;
      }
      header nav a:hover,
      header nav a[aria-current] {
        color: var(--ink);
      }
      .mark {
        display: block;
        height: 30px;
        width: auto;
      }
      .mark.dark {
        display: none;
      }
      @media (prefers-color-scheme: dark) {
        .mark.light {
          display: none;
        }
        .mark.dark {
          display: block;
        }
      }
      h1 {
        font-family: var(--serif);
        font-weight: 500;
        font-size: 2.2rem;
        letter-spacing: -0.015em;
        line-height: 1.1;
        margin: 0 0 18px;
      }
      h2 {
        font-family: var(--serif);
        font-weight: 500;
        font-size: 1.45rem;
        letter-spacing: -0.01em;
        line-height: 1.2;
        margin: 40px 0 10px;
      }
      h3 {
        font-size: 1.02rem;
        margin: 26px 0 4px;
      }
      h4 {
        font-size: 0.95rem;
        margin: 20px 0 4px;
      }
      p {
        margin: 12px 0 0;
      }
      a {
        color: inherit;
        text-underline-offset: 3px;
      }
      ul,
      ol {
        margin: 10px 0 0;
        padding-left: 22px;
      }
      li {
        padding: 3px 0;
      }
      li > p {
        margin: 0;
      }
      li > p + p {
        margin-top: 8px;
      }
      code {
        font: 0.88em var(--mono);
        padding: 1px 5px;
        border-radius: 5px;
        background: var(--surface);
        border: 1px solid var(--line);
        overflow-wrap: anywhere;
      }
      pre {
        margin: 12px 0 0;
        padding: 16px 18px;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: var(--surface);
        overflow-x: auto;
      }
      pre code {
        padding: 0;
        border: 0;
        background: none;
        font: 0.85rem/1.55 var(--mono);
        overflow-wrap: normal;
      }
      blockquote {
        margin: 12px 0 0;
        padding-left: 16px;
        border-left: 2px solid var(--line);
        color: var(--muted);
      }
      .table {
        margin-top: 12px;
        overflow-x: auto;
      }
      table {
        border-collapse: collapse;
        font-size: 0.92rem;
      }
      th,
      td {
        padding: 8px 14px 8px 0;
        border-bottom: 1px solid var(--line);
        text-align: left;
        vertical-align: top;
      }
      hr {
        margin: 32px 0 0;
        border: 0;
        border-top: 1px solid var(--line);
      }
      .muted {
        color: var(--muted);
      }
      .guides {
        list-style: none;
        margin: 28px 0 0;
        padding: 0;
        border-top: 1px solid var(--line);
      }
      .guides li {
        padding: 0;
        border-bottom: 1px solid var(--line);
      }
      .guides a {
        display: block;
        padding: 14px 0;
        text-decoration: none;
      }
      .guides strong {
        display: block;
      }
      .guides span {
        display: block;
        color: var(--muted);
        font-size: 0.95rem;
      }
      .guides a:hover strong {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .foot {
        margin-top: 48px;
        padding-top: 20px;
        border-top: 1px solid var(--line);
        color: var(--muted);
        font-size: 0.92rem;
      }`;

function page({ path, title, description, section, content, source }) {
  const nav = [
    ["/guides", "Guides", "guides"],
    ["/changelog", "What's new", "changelog"],
    ["/get", "Get Majordome", "get"],
  ]
    .map(
      ([href, label, key]) =>
        `<a href="${href}"${key === section ? ' aria-current="true"' : ""}>${label}</a>`,
    )
    .join("\n          ");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)} | Majordome</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${ORIGIN}${path}" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="#f4efe6" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#14161c" media="(prefers-color-scheme: dark)" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Majordome" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${ORIGIN}${path}" />
    <meta property="og:image" content="${ORIGIN}/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <style>${STYLE}
    </style>
    <script defer src="/analytics.js"></script>
    <script defer src="/_vercel/insights/script.js"></script>
  </head>
  <body>
    <main>
      <header>
        <a href="/"
          ><img class="mark light" src="/wordmark-light.svg" alt="Majordome" /><img
            class="mark dark"
            src="/wordmark-dark.svg"
            alt="Majordome"
        /></a>
        <nav>
          ${nav}
        </nav>
      </header>
${content}
      <p class="foot">
        <a href="${SOURCE}/${source}">This page on GitHub</a>
      </p>
    </main>
  </body>
</html>
`;
}

function write(path, text) {
  const file = join(site, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

const marked = await loadMarked();
rmSync(join(site, "guides"), { recursive: true, force: true });
rmSync(join(site, "changelog"), { recursive: true, force: true });

const guides = GUIDES.map((slug) => {
  const source = `docs/user/${slug}.md`;
  // Upstream's guides name the app they were written for; the same build-time swap as the app.
  const markdown = readFileSync(join(root, source), "utf8").replaceAll("T3 Code", "Majordome");
  return { slug, source, ...readDocument(markdown) };
});

for (const guide of guides) {
  const html = makeRenderer(marked, guide.source).parse(guide.body);
  write(
    `guides/${guide.slug}/index.html`,
    page({
      path: `/guides/${guide.slug}`,
      title: guide.title,
      description: shorten(guide.summary),
      section: "guides",
      source: guide.source,
      content: `      <article>\n<h1>${escapeHtml(guide.title)}</h1>\n${html}      </article>`,
    }),
  );
}

write(
  "guides/index.html",
  page({
    path: "/guides",
    title: "Guides",
    description:
      "How to use Majordome: memory, routines and reminders, the reading list, voice, your phone, a server that stays on, and backing up your notes.",
    section: "guides",
    source: "docs/user",
    content: `      <h1>Guides</h1>
      <ul class="guides">
${guides
  .map(
    (guide) =>
      `        <li><a href="/guides/${guide.slug}"><strong>${escapeHtml(guide.title)}</strong><span>${escapeHtml(shorten(guide.summary, 120))}</span></a></li>`,
  )
  .join("\n")}
      </ul>`,
  }),
);

const changelog = readDocument(readFileSync(join(root, "CHANGELOG.md"), "utf8"));
// On GitHub the first paragraph speaks to contributors; the page starts at the newest version.
const versions = changelog.body
  .slice(changelog.body.indexOf("\n## "))
  .replace(/^## Next$/m, "## In the next version");
write(
  "changelog/index.html",
  page({
    path: "/changelog",
    title: "What's new",
    description:
      "What changed in each version of Majordome for Mac, iPhone and Android, newest first, and what is worth trying.",
    section: "changelog",
    source: "CHANGELOG.md",
    content: `      <article>\n<h1>What's new</h1>\n${makeRenderer(marked, "CHANGELOG.md").parse(versions)}      </article>`,
  }),
);

const urls = [
  ...STATIC_PAGES,
  "/guides",
  ...guides.map((guide) => `/guides/${guide.slug}`),
  "/changelog",
];
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${ORIGIN}${url}</loc></url>`).join("\n")}
</urlset>
`,
);

console.log(`site pages: ${guides.length} guides, changelog, sitemap (${urls.length} addresses)`);
