# Majordome decisions

Agreed on 2026-11-15. `servo` is the codename; **Majordome** is the public name.

**Brand.** Majordome is the product. `majord` is its always-on process, in the Unix daemon tradition
(launchd, systemd, sshd): the CLI command, the launchd and systemd service names and the log prefix.
The icon is a cloche, the butler's serving dome ("dome" is in the name), whose knob is a green status
light; the wordmark can show the daemon inside the name: **majord**ome.

## Product

- A public, open-source second brain and always-on agent app. A hard fork of T3 Code (MIT, T3's
  copyright notice kept).
- Majordome absorbs obrain. obrain moves to `packages/obrain` and is still published to npm as
  `obrain`. It is the one source for the skills, vault templates and setup wizard.
  - Its skills follow what the app does (2026-12-01). They had drifted: they wrote memory under a
    heading Majordome's `memory.md` lacks and kept to-dos in `todo.md` while the app adds to
    `To-dos.md`, because features changed the app's own prompts and patched obrain's text on the
    way in. So a format the app relies on (memory lines, `me.md`, `To-dos.md`, a topic's
    `log.md`) changes in obrain first, and the sync refuses a `me.md` whose headings differ.
  - Each new version brings the built-in skills and `AGENTS.md` up to date in existing folders
    where they are still exactly as an earlier version wrote them; an edited one stays.
- Coding stays in the real T3 Code. T3's coding UI is hidden behind a flag that is never exposed,
  kept only to make upstream merges easy.
- **Add, don't edit.** `upstream` (pingdotgg/t3code) stays a git remote. T3's core (runtime,
  provider adapters, transport) stays close to upstream; brain features go in new packages and
  routes. Upstream fixes are cherry-picked.
- Provider-agnostic. Every provider T3 supports keeps working, and brain features must work the
  same with each of them. obrain becomes provider-agnostic too.
- **Opinionated, for non-technical people.** Screens use plain words ("History", "Undo this",
  "Back up", "Your phone"), not git, GitHub, Tailscale, terminal or API key. Early versions may
  show some plumbing when there is no simpler way yet.

## Vault and memory

- Obsidian is optional. Majordome shows notes and images itself; an "Open in Obsidian" button is
  there for people who use it, and the vault stays Obsidian-compatible. A built-in editor comes later.
- Any vault works: folder roles (inbox, daily, projects…) come from config in `.majordome/`.
- Memory layers:
  - Always loaded: `CLAUDE.md` and `memory.md` (size-capped; when full, the agent merges entries).
  - Always loaded, in part: `me.md`, the owner's facts that stay true (2026-11-27; see "The owner's
    own facts" below).
  - Loaded when recent: today's and yesterday's daily notes.
  - Loaded by name only: the other open topics, each with the "Where things stand" lines of its
    log (2026-11-25; see "What one topic knows of the others" under Milestones).
  - Searched: everything else, through a SQLite full-text index the server rebuilds. Not in git.
  - Nightly dreaming: a routine moves anything worth keeping into `memory.md` or project notes.
- **The owner's own facts (2026-11-27).** Name, address, phone, employer and household had no
  home: an address sat in one dated memory line, exposed to the nightly merge-or-drop. They go in
  `me.md` at the vault root (`me` in the config), one `- Label: value` line under fixed headings.
  - It is not a section of `memory.md`: memory is dated lines the pass may merge and drop under
    a size cap; these are undated, have one home each and are never tidied away.
  - Only "Me" and "Contact" are loaded into every conversation, with one sentence saying the rest
    is in the file. A note read only on demand gets forgotten and the city guessed; a note loaded
    whole sends a household's details with every routine.
  - Passport, ID, tax, social security and bank account numbers are never in a note. The owner
    refused plain text in a git-synced folder, so they are saved keys, which `me.md` names.
    Saved keys were chosen over private documents because they need no approval card (a form
    filled by a routine would otherwise wait), Settings saves one on every computer, and the
    last-day reminder fits a passport. Unlike an API key, such a number has to be read to be
    typed into a form, so it reaches the model for that turn; the tools say it goes nowhere else.
  - Asked for a saved ID number, the assistant read the file and wrote the number in its
    reply, which left it in the chat history (2026-11-27). `use_saved_key` now also returns the
    value masked to its first and last characters: the assistant answers with that and leaves
    the file unread, and says the whole number only when the owner has to type it themselves
    or asks for all of it.
  - A run's commit subject is the chat's title, which starts as the owner's first words. A
    run could put such a number in the notes' history that way, so the subject leaves out long
    runs of digits and long unbroken strings (`withoutNumbers`).
  - Named `me.md`, shown as "About you". `personal` already means life admin in many vaults,
    `profile` reads as preferences (memory's job), and "key facts" is the per-conversation list.
  - New notes welcome their owner once (2026-11-27). The setup page's fields only exist on the
    computer, and a phone owner is sent to a browser for setup, so the name is also asked by a
    card on Today, on web and phone alike, followed by three cards on how Majordome works. The
    folder's config carries `welcome: pending` from the day it is started until the card is
    finished or skipped, so it shows once per folder whichever device ends it, and never on a
    folder older than the card. The words are shared (`majordomeWelcome.ts`). On the phone it is
    a sheet that asks the name alone (2026-11-27): the card stacked on Today's own hints read as
    clutter.
  - The phone opens on the topics, not on Today (2026-11-28). A greeting and a box gave nothing
    to read; the list shows what moved. There is no tab bar: the list is the only root, Today is
    a strip fixed under the title that opens the day as a page, and Settings is a button in the
    header. Chats that wait for the owner (an OK, an answer, a new reply) rise above the topics,
    which otherwise keep the owner's order; only the first is a card, and it answers in place
    only when the request is one short line, because a yes given from a list must be a yes to
    something fully read. The box at the bottom opens a new chat with the message sent
    (`sendOnOpen.ts`), and with no connection keeps the words as a journal line. Today is one
    sheet (to-dos, routines, journal) with no Overview. A single conversation that files what is
    said into topics was drawn and kept for a later comparison, as were designs where the
    assistant decides, line by line, whether an answer is wanted.
  - Settings on the phone leads with state, and can be talked to (2026-11-28). The computer and
    the AI accounts are the first rows and say how they are doing; each computer's page owns its
    own switches. A button in the header opens one continuing "Set-up" chat, stored like the
    routines conversation and left off the list unless it waits for the owner. It uses the tools
    every chat already has; what the assistant may change was not widened.
  - No setup interview. The welcome page has two optional fields, what to call the owner and
    what they want help with first: the name, language and time zone start `me.md` with no model
    call, and the second is sent as the first chat. After that the assistant saves what it is
    told and searches the notes before it asks. A vault older than `me.md` is not left to the
    owner to fill by asking: the first memory pass after the update is told, once, to start the
    note from what the vault holds, and runs for that even on a night with no changed note. obrain's `brain-setup` skill is left
    out of Majordome's starter notes (the npm package keeps it): nothing in the app ran it, and it
    rewrites `AGENTS.md` and opens Obsidian.
- Standard markdown links, and Obsidian's `[[wiki links]]` resolve the way Obsidian does. Images in
  `attachments/` next to the note.
- **A topic's documents live in its folder, in git like notes** (a bill, a lease scan), up to 25 MB
  each, with no git-lfs and no gitignore: one place to look, one backup, and the agent reads them
  like any file. Anything that is not Markdown in the folder is a "file"; the Files card in the
  topic's conversation lists them. The costs are accepted: about twice the disk (the working file
  plus its copy in history), deleting a file frees nothing, and backups grow. So the card warns
  once history passes about 1 GB, and nightly folder and Drive copies are kept 5 deep, not 14.
  Sensitive ones go to Tier B instead ("Keep private"), linked to the topic but outside the vault.
  Larger files still stay in your file store, and notes link to them.
- The agent writes to the vault directly, one git commit per run, with the diff in the feed.
  A run's edits to the files that steer later runs wait for the owner: the root `CLAUDE.md` and
  `AGENTS.md`, `.majordome/config.json` (it holds the routine limits and names the folders),
  and anything under a `.claude/` or `.agents/skills/` folder. When a run ends they are put back
  as they were and what the run wrote is copied to `.agents/held-back/` under flat names, for the
  owner to copy back by hand; there is no screen for it yet. Everything uncommitted counts as the
  run's, so what the owner changes through the app (the limits, a note edited in Notes) is
  committed at once, and an edit made in another editor is held back too when a run ends before
  the next autosave. A run that commits its own change with git is not caught.
- **The assistant writes skills for itself, and the owner keeps them** (2026-11-22, after Hermes
  Agent). A skill is a `SKILL.md` in the vault's `.agents/skills/`, so it travels with the brain
  and every provider reads it. A conversation with the owner, and nightly dreaming, may write one
  when a way of doing something will come back; other unattended runs are not told to. A skill
  steers every later run, including the unwatched ones, so a hostile page or email must not be
  able to plant one: what the assistant writes goes to `.agents/proposed-skills/` and is used
  only once the owner keeps it in Settings, then Skills. The rule does not rest on the prompt:
  when a run ends, anything it changed under the skills folder is moved to the proposals and the
  folder is put back (`holdBackRunChanges`). Proposals are files, not approval cards, because a
  card dies with its run and a nightly run cannot wait for an answer. "Stop using" moves a skill
  back to the proposals, so there is a way back; an agent can neither keep nor remove one.
- **What the assistant has, drawn on request** (2026-11-26). Asked in a chat what it knows, can do
  or can reach, the assistant calls `describe_setup`. The server gives the facts (the notes it
  loaded, kept skills, this AI account's connections, saved keys and private documents by name),
  because an assistant asked about itself otherwise answers from belief. The server also draws
  them, as a map with the chat in the middle: the first version let the assistant draw, and it
  made three lists in boxes that changed with each ask. The assistant adds what only it knows,
  its own tools and the page's few words in the owner's language, and shows the page with
  `html_render`, the one tool every provider adapter knows shows a page; that tool reads a page
  the server drew whatever the chat itself may read. A box opens onto what is behind it: the
  start of a loaded note, what a skill or a key is for. Those texts are in the page only, which
  is the owner's screen; the assistant's answer from the tool stays names only. Since 0.10.78 the icon in a chat's header
  opens the same map without a turn of the assistant (`majordome.drawChatSetup`): nothing in it
  needs a model. The assistant's own tools are then the ones its last session reported when it
  started (Claude lists them; other providers do not, and the box is left out), named by kind.
- **Topics.** The sidebar's main list is the owner's long-running topics ("Accounting", "Trips",
  "Fitness log"), not chats. A topic is one continuing conversation tied to one folder
  of the vault (an existing one or a new one); each session in it starts with that folder's notes.
  Its real memory lives in the folder (e.g. a running `log.md`), so the chat can be compacted or
  restarted without losing anything. Topics stay forever, in the owner's order, and never settle.
  Topics are defined in the vault (`.majordome/topics.json`) so they travel with the brain.
- **Recent** sits below Topics: one-off chats, which move to **Done** after 7 days. Any of them can
  become a topic in one action. Each topic shows an icon (picked from its title, changeable) and the
  gist of its latest message.
- **Words.** T3's "settle" is **Done** in Majordome ("Mark as done", the Done section, "Bring
  back"); **Archive** keeps its name and means out of sight, in Settings. A topic is never
  "done": it is **closed** ("Close this topic", Closed topics, "Reopen").
- **First topics are suggested** once from the vault's folders; the owner accepts or skips them.
- **No projects in the interface.** Majordome shows only vaults; with one vault there are no
  project names or badges anywhere and new chats and topics go into it. Several vaults get a small
  switcher.

## Servers and sync

- **One server owns everything by default.** The vault, its history, big files and sensitive
  documents live on one Majordome server; the desktop app and the phone are windows onto it, so
  most people never need sync. It runs on "this computer" by default (background service), with
  "Set up a server for me" (one button, Hetzner) or a terminal guide for 24/7 routines.
- **How a hosted server is made (2026-11-23).** The address broker makes it, since it is the one
  service Majordome runs and already holds secrets: a person opens a page with an invite code
  and lands on their server, paired as its owner with the same one-time setup secret "Set up a
  server for me" uses. The page (`majord.me/start`) asks for a Majordome account first, and the
  server starts with that account as its owner, so a customer who loses every paired device
  signs in again. Making a server sits behind a small interface (create, delete, address) with Fly.io as the first host.
- **How a hosted server is paid for (2026-11-24).** Three ways, one record: by card on
  `majord.me/start` through Stripe (Managed Payments, so Stripe's Link is the seller of record and
  handles tax), in the iPhone app through Apple's In-App Purchase, talking to StoreKit directly
  with no RevenueCat between, and in the Android app from Google Play through Play Billing. Apple
  and Google are the sellers for their stores.
  One monthly price, the same everywhere, with a free trial once per account. The broker keeps who
  has paid in its own database and only ever asks a provider how a subscription stands, never
  believing a notice or the phone. One live subscription and one server per account. A server
  no longer paid for is stopped and its notes kept 30 days before it is deleted. Invites stay,
  for people let in for free. The phone app never points to the website to buy. No feature
  depends on having paid: a hosted server and one on the owner's own Mac do the same things,
  except for the AIs below.
- **Which AIs a hosted server offers (2026-11-29).** A paid server offers only the AIs whose
  makers clearly allow use on a server someone else sells: Claude and Mistral. OpenAI asks for
  approval before a paid or remotely hosted app uses ChatGPT, and Gemini is left out. Nothing else
  either: no Cursor, and no agent from the ACP Registry, which could be ChatGPT again. A server made
  from an invite, and one the owner runs, offer all four. The broker sets `MAJORDOME_HOSTED_KIND`
  (`paid` or `invite`) when it makes the server; one with none, made before, counts as an invite.
  The server reports no account of an AI it does not offer, so every client follows without a
  rule of its own. No hosted server keeps a Claude token pasted from `claude setup-token`:
  Anthropic does not let a platform collect or store Claude sign-in tokens. Sign in to Claude,
  which completes on Claude's own page, stays.
- **What a server is called (2026-11-23).** One the owner runs is "Your server" ("your server"
  in a sentence), not "Always-on server". One Majordome hosts is "Majordome server" ("your
  Majordome server"), drawn with a cloud. The host's name (Fly, or any other) is never shown, and
  nothing is called "cloud". A hosted server says what it is: it is created with
  `MAJORDOME_HOSTED=1` and reports that name; the app never guesses from the address. The image
  names itself "Your server", and a connection saved under the old name is shown under the new.
  The settings page is "Your servers" (2026-11-26): it lists every server the app is connected
  to, so that Others > Computers, upstream's page, can be hidden later without losing anything
  a person needs.
- **One package, one container image.** The same server runs on a Mac, a VPS or, later, a per-user
  cloud machine. **Hosted Majordome** is the next piece of work (2026-11-23): one isolated machine per user, paid, offered as a
  choice at install beside "this computer" and "your own server". To start (2026-11-23), the
  customer signs their own Claude plan in on that server, with the sign-in from the app that
  exists today, and pays Majordome for the server only: no AI in the price, no API key, no
  metering.
  Since 2026-11-28 the plan can also be ChatGPT or Gemini: set-up offers the three on the
  computer and the phone, any one signed in is enough, and the image carries all three programs
  (Gemini's is 280 MB and would not fit comfortably on the 3 GB volume). Majordome names an AI
  by the plan its owner pays for, "ChatGPT" and "Gemini", not Codex and Antigravity
  (`MAJORDOME_AIS` in `packages/shared/src/majordome.ts`). Since 2026-11-29 Mistral is the
  fourth, run through Vibe, Mistral's own program from the ACP Registry. The image carries Vibe
  too, and an account is Mistral by its registry agent id, since every registry agent shares one
  driver.
- **No forge.** The server's vault already is the git repo. For people who edit in Obsidian on a
  laptop, the server can expose it as a git remote (advanced).
- **History is a local git repo, created silently.** No remote and no account by default. "Undo
  what the agent did" is a button.
- **Back up my brain** offers two choices: connect GitHub (device sign-in, Majordome creates a private
  repo) or choose a folder (iCloud Drive, Dropbox, USB), which gets a nightly `age`-encrypted
  `git bundle`. A secret scan (gitleaks) runs before every backup and pauses it on a hit. iCloud
  Drive comes next (2026-11-23) as a named choice that fills in the folder, offered only when the
  backup runs on a Mac: Apple gives a server no way to write to it. Google Drive comes after, for
  notes that live on a server: the same encrypted bundle, with the limited `drive.file` permission
  (needs a Google OAuth app registration).
- **Two machines stay in step directly, with no forge between them.** One server (the owner's
  computer) holds a link to the other: its address and an owner session there, kept in the secret
  store. Every 5 minutes it asks the other for what is new since the last commit it knows, rebases
  its own saved changes on top, and sends them as a git bundle over Tailscale HTTPS; the other only
  answers and only fast-forwards. The desktop app makes the link by itself when it sees the same
  brain on its own server and on another connected one, and the one-button move makes it when the
  notes are copied. The session is replaced before its 30 days run out; a link the other machine
  no longer accepts is made again by the app. A vault may have a link, a git remote, both or
  neither, and neither waits for the other.
- **The backup's history is never rewritten to fit the other machine.** The exchange with the
  other machine runs before the push to the git remote, so both normally get the same history.
  When this machine's commits are already on the remote and the other machine has new ones too
  (the two were out of touch), this machine does not rebase: the other one replays its own new
  commits on top instead. Without this the two upstreams would each ask for a different order
  forever.
- **A note changed on two machines keeps both versions as files**, the way Dropbox and iCloud do:
  what arrived keeps the name, this machine's version sits beside it as
  `name (version from <machine>, <date>).md`, and syncing carries on. An edit wins over a delete.
  Majordome never force-pushes. No conflict branches: choosing between branches is a git idea, and
  two files are something anyone can read, and the assistant can combine.
- **Phone access:** a home-screen web app over HTTPS, which iPhone web push needs. The main way
  (2026-11-22) is a public `*.majord.link` address: installing Tailscale on the phone was the step
  people would not do. Majordome runs one small hosted piece for it, the address broker in
  `infra/broker`, which hands each computer a Cloudflare Tunnel; it keeps nothing about accounts and is not in
  the path of the traffic, but Cloudflare is, and the server is then reachable from the internet
  behind its own pairing and sessions. Tailscale (`*.ts.net`) stays as the private way, and
  same-Wi-Fi pairing as a fallback without notifications. T3 Connect belongs to T3 and stays off.
- **Accounts are identity only (2026-11-23).** A Majordome account (Clerk, on `majord.me`) is
  optional on the owner's own computer and required for a hosted server. A server remembers one
  account as its owner; a device signed in to it shows a 60-second token, the server checks it
  against the account service's public keys, and hands back the one-time credential a pairing
  link carries, so nothing downstream knows about accounts. The list of an account's servers
  lives in the account's own metadata, which only its holder can write: no service of ours
  keeps who owns which server, and the account service never holds a key to a server. A
  browser signs in at `majord.me/open`, because the account service only signs in on its own
  domain and every `*.majord.link` address is another person's server.
- **Push notifications, only four kinds:** a run is waiting for you, "Start my day" finished (its
  first line), a run couldn't finish, and an agent's `notify_me` when you asked it to tell you
  (one per thread every 30 seconds). "Notifications" lists the devices that get them; "Your
  phone" is setup only.
- **"Start my day" and "Review my week" run in Auto** (the provider approves routine actions and
  asks for risky ones), or auto-accept edits where the provider or a policy ceiling has no Auto.
  "Digest my inbox" auto-accepts edits, since it reads files from outside the vault.
- **Your edits are saved too.** Every 5 minutes Majordome commits the owner's own edits as "Your
  edits", authored by the owner, after a gitleaks check. It replaces `brain-sync`.
- **GitHub backup** is an optional off-site copy, not how machines stay in step. It uses a "Majordome" OAuth app with GitHub's device sign-in (public client id, no
  secret) and creates a private `majordome-brain` repo, pushing after every save. OAuth apps can only
  ask for the broad `repo` permission; the screen says so. A vault that already pushes somewhere
  shows as backed up.
- **Folder backup** is a nightly `age`-encrypted `git bundle`, encrypted with a passphrase the owner
  chooses, kept in the Keychain and shown once as a recovery phrase to write down. Restoring one
  (welcome screen and Back up my brain) always makes a new folder, never writes into one that
  exists, and does not keep the passphrase; `age -d` and `git clone` still work without the app.
- **One runner, chosen explicitly.** `.majordome/runner` names the server that runs routines and the
  inbox watcher. Moving it is one button; if it is offline, the Overview says so. No heartbeat (it
  would commit every few minutes through git) and no automatic takeover in v1.
- **A server made from the app is paired without a code.** The new server gets one setup secret
  in its first-boot script and stores it as a single-use owner pairing link; the secret carries
  its own expiry, so neither a restart nor wiped state revives it. Only the computer that made
  the server holds it, and it is only reachable on the tailnet. That computer then asks the
  server for ordinary pairing links for the app and the phone.
- **Removal deletes by label, not by name.** Every Hetzner resource a move creates carries the
  move's id as a label, and each id is written to state before the next call. Removing deletes
  only resources with that label, after bringing notes and routines back.
- Sessions:
  - Each thread has one owner server, and only the owner writes to its event log. Every other
    server keeps a read-only copy.
  - To continue a thread elsewhere, ownership is handed off and the new server starts a fresh
    provider session from the transcript.
  - Logs travel through a separate `brain-sessions` git repo, `age`-encrypted, pushed after every
    turn.
  - Before an event leaves the server that recorded it, secrets are removed, Tier B content is
    replaced by a placeholder, and large tool output is summarized.
- The app connects to several servers at once and lists all their threads together. New threads
  start on the notes folder's home (2026-11-22): the always-on server (a connected server other
  than the app's own that runs the folder's routines and whose provider is signed in), else the
  app's own server. A phone only sees the always-on server, so conversations kept on the owner's
  computer were invisible there. When the home is another server that cannot be reached, the app
  refuses to start a thread rather than split a topic's history. Existing threads are not moved; a
  topic's thread on a server that is not its home is listed under the topic.

## Credentials and documents

- **Tier A, integration keys.** Config holds references, never values. Sources: macOS Keychain,
  encrypted file, env, `exec` (Infisical, 1Password…). Values are injected when a request goes out;
  the model and the file tools never see them.
- **Saved keys (2026-11-25).** The owner also saves keys for the assistant itself: an API key for
  a service it should read. They live in the server's encrypted key file, the one `majord secret`
  writes, listed by name with what each is for and when it was last used. An agent reads the
  names (`list_saved_keys`), takes one as an owner-only file read inside a single command
  (`use_saved_key`), and saves one the owner hands it (`save_key`). A saved key is a standing yes:
  no card, in chats and in routines, because the owner asked to stop being asked. The value never
  enters the conversation or its log. Only the owner removes a key. A saved key can instead hold
  a reference to an item in a secret source and is then read from the source at each use.
  Bitwarden Secrets Manager is a source (`bws`, machine-account token kept as a saved key the
  assistant cannot take); the Bitwarden password manager is not, since it needs a master password
  an unattended server cannot type. A key may carry the last day it works, set by the owner or
  told to the assistant. It is a reminder only: the key is still handed over past that day, with a
  note for the owner, since only the service knows whether it really stopped. The day is typed in
  Settings or said in chat, not on the secret card, which stays upstream's.
  - **Several computers (2026-11-26).** Each server keeps its own keys, but the owner thinks of a
    key as theirs, not a computer's: a key saved on the Mac was invisible to the assistant on the
    always-on server, which said there were none. The app, connected to every computer, is what
    carries a key: Settings saves a pasted key on each connected computer that holds the notes,
    removes from each, and shows one list that names a computer only for a key some computer
    lacks. Servers do not exchange keys. A sealed exchange between the two linked servers was
    designed and reviewed (`age` to the other's public key over the notes link, versions and
    removal markers) and left out: it is a week of sync machinery whose gain is a computer that
    was off catching up by itself, and it would copy every key to an internet-facing server
    without the owner typing it there. Pasting again is the fallback, and the list says when it is
    needed. An empty `list_saved_keys` names the computer it looked on.
- **Tier B, sensitive documents.** A folder of `age`-encrypted files outside the vault. It works
  on any OS, unlike a macOS encrypted disk image. One file is decrypted to a temp path after you approve, then deleted. Every
  access is logged.
  - Each server keeps its own documents in its state folder, encrypted to one `age` identity made
    on first use: in the Keychain on a Mac, in the server's secret store (a 0600 file) elsewhere.
    On a server the key therefore sits beside the ciphertext; the encryption keeps documents out
    of the vault, its sync and plain reads, not away from whoever controls the server.
  - An agent asks by name with a reason (`request_private_document`). The request is the secret
    request card with `delivery: "private_document"`, so it is in the conversation, makes the run
    "waiting for you" in the feed, pauses the routine time limit, and sends a push. No answer in
    24 hours denies it.
  - Allowed, the copy lives under the attachments folder, the one place outside the workspace
    every provider may read, in a 0700 folder; it goes when the run ends or after 15 minutes, and
    start-up clears whatever a crash left.
- **Tier C, personal passwords.** Out of scope; they stay in a password manager.

## Always-on

- v1: routines and an inbox watcher, posting to the feed. The Majordome app is the main way in.
  Telegram, email and other channels come in v2.
- **Default routines**, created when a vault is opened, on by default and editable in a Routines
  screen: "Start my day" daily at 8:00, "Review my week" Sundays at 18:00, "Digest my inbox" when
  files land in the inbox, "Tidy my memory" nightly at 3:30. Built on T3's scheduled tasks, with a turn cap each.
  Routines and one-time reminders are created and changed by talking to the assistant, beside the
  list on the Routines screen; the scheduled-task form is T3 mode only.
- **Inbox watcher:** waits for 2 minutes without new files, then starts one run for the batch.
- **Feed:** one screen, newest first: each routine or thread run with its status (done, failed,
  waiting for you), the start of the agent's reply, the notes it changed and **Undo this**.
- **Undo this** reverts that run's commit as a new commit ("Undo: …"), never rewriting history. If
  later changes touched the same lines, it stops, says so, and leaves the vault untouched.
- Unattended runs can read and write the vault and read the web. A shell, Tier B, and any outward
  action (sending email, posting) need approval.
- Approvals go to a queue and send a push. With no answer they are denied after a timeout (24h).
- **The assistant sets the app up too.** An agent reads what the settings screens show with
  `get_majordome_status` and makes one change at a time with `change_majordome_setting`. One table
  (`apps/server/src/majordome/settingsChanges.ts`) sorts every change: safe ones happen at once
  (back up now, routine limits, adding or renaming a topic); ones that are hard to take back
  (stopping a backup, forgetting a sign-in, removing a topic or a private document) first show the
  owner a card in the conversation, the secret request card with `delivery: "approval"`, and
  nothing happens without a yes; sign-ins, passphrases, adding a private document, a phone and the
  always-on server are never done by an agent, which answers with the screen to open.
- Each server uses its own provider logins. **Limits, not money** (providers don't report cost the
  same way): an unattended run stops after 20 minutes of work (time waiting for the owner doesn't
  count), and a vault starts at most 20 unattended runs a day, then routines pause until tomorrow
  with one notification. Both are set in Routines and stored in `.majordome/config.json`. "Run now"
  is never capped.
- The Overview screen shows servers, the runner, sync state, schedules, which secrets resolve, the
  Tier B access log and index health.

## Already in upstream

Found while importing T3 Code. Reuse these instead of building them:

| Planned               | What T3 Code already has                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Cron routines         | Scheduled tasks: once, interval, time of day, webhook (`apps/server/src/scheduledTasks`)                                            |
| Always-on server      | `t3 service install` (launchd / systemd), see `docs/user/background-service.md`                                                     |
| Secret references     | Secret providers with references and a provider registry (`packages/secret-provider-*`), 1Password today, plus secret request cards |
| Thread handoff        | Portable handoffs carry context to a new provider session (`docs/user/portable-handoffs.md`)                                        |
| Multi-server client   | Environments: one client, several servers                                                                                           |
| Tailscale and pairing | `packages/tailscale`, pairing links, `t3 up`                                                                                        |
| Session store         | Event-sourced threads in SQLite (`apps/server/src/orchestration-v2/EventStore.ts`)                                                  |
| Web app manifest      | `apps/web/public/manifest.webmanifest`                                                                                              |

Upstream's mobile push and its iOS and Android apps go through T3 Connect and T3's store listings,
which a fork cannot use. Majordome's phone is a PWA plus web push for v1; a native iPhone app built
on `apps/mobile` under Majordome's own identity is M8.

The author's `brain-sync` launch agent (auto-commit, pull with rebase, pause on conflict, gitleaks
gate) is the model for Majordome's sync. It is switched off on each machine when Majordome's sync
takes over.

## Milestones

1. **M1.** Fork, hide the coding UI, open a vault as the workspace, note viewer, chat with the
   memory layers loaded, one commit per run. _Done._
2. **M2.** Explicit runner on top of scheduled tasks, default routines, inbox watcher, feed, History
   with "Undo this". _Done._
3. **M3.** Phone (PWA, web push, QR pairing, guided Tailscale) and "Back up my brain" (autosave,
   GitHub, folder), then iCloud Drive as a named choice, then Google Drive.
4. **M4.** One server by default: container image, "Move to an always-on server" guide, provider
   sign-in from the phone or desktop, big files and sensitive documents served by the server.
   _Done:_ the signed macOS app on GitHub Releases, `majord` as a login service
   the app installs (on by default, "Quit Majordome Completely" stops it), the container image with
   a Tailscale sidecar, and the guide. Claude signs in on a server from the app (a link and a code). Big files and sensitive documents wait for M5.
5. **M5.** Keychain, encrypted-file and `exec` secret providers; Tier B with `age`. _Done._
   Tier A: Keychain, encrypted file (`majord secret set`), command and environment variable sources
   beside 1Password, and the Secrets settings page is on. The encrypted file's key sits beside it,
   readable only by the server's user: it protects a copied or backed-up file, not a server that is
   already compromised. Tier B: Settings > Private documents, the two agent tools, the access log.
6. **M6.** Dreaming, search index, Overview screen. _Done:_ dreaming is a fourth default routine,
   "Tidy my memory", nightly at 3:30, skipped without a run when no note changed since the last one.
   The search index is a per-vault SQLite file in the server's state, with search in Notes and the
   `search_notes` agent tool. Overview is a health page: one verdict, then machines, routines,
   notes, AI and access, and phone, each line linking to where it is fixed; it lists secret sources
   but not whether each secret resolves, which needs a server check that reads them.
7. **M7.** Advanced. _Done:_ two machines keep the notes in step directly every 5 minutes, linked
   by the app with nothing to set up, with GitHub as an optional backup beside it; both versions
   kept when a note changes in two places. _Untested between two real servers._ _Dropped unless
   asked for:_ session replication (the app already lists every server's conversations together,
   and a conversation can be handed to another server), and a git remote served by the server for
   Obsidian on a laptop (the GitHub backup is that remote).
8. **One-button move.** _Done, for Hetzner; untested against real accounts._ "Set up a server for
   me" in Settings > Always-on server: the owner pastes a Hetzner API token and a Tailscale OAuth
   secret once; this computer's server creates a firewalled Hetzner server whose first-boot script
   installs Docker, starts the `latest` image and installs the nightly update, mints its one-time
   Tailscale key, pairs with it,
   copies the vault as a git bundle over the tailnet, carries the time zone and the GitHub backup
   sign-in, and moves routines once a provider is signed in there. Provider sign-ins are not
   copied: a Claude sign-in's refresh token must not live on two machines. Today's guide (SSH,
   Docker, auth key, pairing code) stays for other providers. A server updates
   itself: a systemd timer on the host (`deploy/install-updates.sh`, the same file for created and
   hand-made servers) pulls `latest` at 05:00 in the owner's time zone, restarts Majordome only
   when the image changed, and prunes untagged images. The host does it because a container
   cannot replace itself without the Docker socket, which is not mounted. Left: DigitalOcean,
   carrying routines the assistant set up, updating servers created before the timer existed
   (pinned image, no way in: remove and set up again), and holding an update while a run is in
   progress.
9. **M8.** Native iPhone app, after M3. It pairs with the owner's server like the PWA and adds what
   a web app can't: it opens with no connection, and what is typed offline is kept and sent when
   the server is reachable. The assistant still runs on the server: an iPhone can't run Claude Code
   or sign in with a Claude plan, and a pay-per-use API key is not the deal Majordome offers.
   Editing existing notes offline stays with Obsidian, which keeps sync conflicts off the phone.
   Built as a Majordome mode on top of upstream's React Native app (`apps/mobile`), add, don't
   edit, so its pairing, connection layer, chat and on-device database are reused and upstream
   merges stay cheap. A Swift rewrite would redo all of that.
   - **First cut, the owner's phone through TestFlight:** Majordome's name, icon and bundle ID
     under the owner's Apple account, with T3 Connect sign-in off; pair; chat with the assistant;
     Today; offline capture of a note or a request, shown as waiting to send.
   - **Where the first cut stands (2026-11-23):** it builds and runs in the iPhone simulator as
     Majordome (identifier `io.github.wozacosta.majordome.ios`, the owner's Apple team), pairs,
     lists the topics as conversations above the other chats, and opened on Today (since 2026-11-28
     it opens on that list, see "The phone opens on the topics" above): the day's note, to-dos
     that can be ticked, and a box that adds a line to the note. A line typed with no connection is kept on the phone, shown as
     waiting, and sent when the server answers; the app reopens offline on the note it last saw.
     Requests typed offline use upstream's own message outbox. Not done: a TestFlight build, a
     run on a real phone, and the long tail of coding words on the chat screens.
   - **Then:** push sent by the owner's server with the owner's own Apple push key (the same four
     kinds as web push), share-sheet "Send to Majordome", and the remaining screens (topics, feed,
     routines, notes). The share sheet is also how a link reaches the reading list from the
     phone: a home-screen web app cannot appear in the iPhone share sheet, so until then links are
     pasted in the app, and no Apple Shortcut or token endpoint is built as a stopgap.
   - **Where it ships first (2026-11-24):** Mac, iPhone and Android. Linux and Windows come
     after; until then the landing page marks them "coming soon" and takes an email, kept by
     the address broker, for one message when each is ready. This replaces "not planned: the
     App Store and Android". The PWA stays the phone until the apps are out.
   - **Push for the phone apps goes through the address broker (2026-11-28).** Apple's and
     Google's sending keys belong to the app's publisher, and a public app cannot put them in
     each owner's server, so "the owner's own Apple push key" above only ever worked for the
     owner. The phone gives its device token to each computer it is paired with, over the
     connection it already has; the computer keeps it beside its web-push devices, so one
     decision reaches both; and it sends each notification to `POST /v1/push` on the broker,
     signed with the Ed25519 key it already signs address requests with. The broker checks the
     signature, limits each key and each network per hour, and forwards to APNs or FCM. It
     stores no token, title or text, only the counts. The cost, said in the user guide: a
     notification's title and line pass through the broker and Apple or Google, where web push
     goes straight from the server, encrypted for the browser. A server with another address
     service, or an organization's policy against outside connections, sends no native push and
     the phone says so.
10. **Next, ahead of M8 (2026-11-23).** Hosted Majordome, a paid choice at install, with the customer's own Claude plan (see
    Servers and sync). Fly.io first, always on, with UpCloud as the fallback (2026-11-23). No single host: in 2026 Hetzner rationed new cloud servers
    and every host raised prices as memory got dearer, so creating a server goes behind one small
    interface (what is on offer and its price, create with a start-up script, status, delete)
    with Hetzner, already built, as the first of several. The start-up script and everything
    after it (pairing, copying notes, moving routines) do not depend on the host.
    The AWS shape, if the price needs it: the same image, one container and
    encrypted volume per user, an HTTPS address per user instead of Tailscale, and machines that sleep
    and wake for routines and when the owner opens the app, to keep the price low.
11. **Later, from the owner's TestFlight notes (2026-11-24).** Four things asked for while using
    the iPhone app, in no order; not designed yet unless marked done:
    - **A topic's side panel on the phone.** Done 2026-11-25: a chat's header on the iPhone
      opens a sheet with "In short", the key facts and, for a topic, its files (open, add,
      remove). Left on the computer only: "Draw it", key-fact search, and adding or removing a
      private document.
    - **What a topic can reach, and taking it away.** Done 2026-11-25, without per-topic scoping
      (the owner dropped it): Settings, Passwords and keys lists the keys saved for the assistant
      on a server, on the phone and the computer, and each can be removed there. See "Saved keys"
      under Credentials and documents.
    - **What one topic knows of the others.** Done 2026-11-25. Every conversation is given the
      other open topics by name, folder and where each stands (up to 40, one line each), not
      their notes, and is told to look inside one when the question touches it and to name that
      topic in its answer. No central topic was added: `memory.md` already is the one note every
      conversation starts with, so the prompt and the guide name it as the place for a fact that
      concerns several topics. A second shared place would have had to be loaded everywhere too,
      and would have competed with it. (`me.md`, added 2026-11-27, holds a different kind of
      thing: see "The owner's own facts".) A chat's side panel, and the phone's sheet, show "What
      this chat knows": the notes it starts with and the topics it only knows the standing of.
      It is read when the panel opens, so it shows what a conversation started now would get. A
      long-running one is given the same notes again with its first message of a later day
      (2026-11-25): the server compares the local day of the thread's previous message with
      today, so nothing is stored. By day and not on every change, because a chat writes to the
      daily note itself and would be handed its own edits back each turn; not "when the chat is
      reopened", because the server does not know a chat was opened, only that a message came.
      The refresh says it replaces the earlier notes and leaves out the routines guide, which
      does not change. Not refreshed: a session after its provider compacts it, which nothing
      reports the same way across providers. Not done: a record of which
      topics a chat actually looked in. Providers report file reads in different shapes, so a
      list built from them would be wrong for some; the answer naming the topic is the record.
      Since 2026-11-28 the topics are listed to the assistant as links (`app://topic/<id>`) and
      it is asked to name the one it looked in with that link, which the computer and the phone
      draw as the topic's badge: its icon and name on its colour, opening the topic. Not done
      by matching topic names in the text: "Work" or "Home" is too often an ordinary word.
    - **Choosing the model again.** Done 2026-11-25, as three levels, not a model list (the
      owner's shape): Quick for the small jobs Majordome does itself (titles, key facts,
      summaries, drawings), Everyday for chats and routines, Powerful when the owner asks for
      it in a chat. Each kind of AI account has its own three models
      (`packages/shared/src/majordomeModelLevels.ts`): they are found by family (haiku, sonnet,
      opus; luna, sol, astra; flash, argon, carbon), so a newer version is picked up without a
      change, and an account with no such family uses its own default for all three. The owner
      can give a level another model in Settings, AI accounts. Quick and Everyday are kept in
      settings T3 Code already reads (`textGenerationModelSelection`, `defaultModelSelection`),
      so titles, the phone and every other reader follow; only Powerful is a new setting. The
      message box on the computer shows the level and changes it; the phone's "Which AI" lists
      the levels above the full list. New chats start on Everyday whatever the last chat was
      on; before, they followed the last chat's model. Not done: a level's options (thinking
      effort) and a level per routine. A routine runs in its own chat, so its level is changed
      in that chat's message box.
      The defaults follow what each maker recommends, read on 2026-11-25:
      - ChatGPT (Codex): Luna, Sol, Astra. OpenAI's
        [models page](https://learn.chatgpt.com/docs/models?surface=app) says Sol "for everyday
        coding, writing", Astra "for demanding work", Luna "most efficient".
      - Gemini (Antigravity): Flash, Argon, Carbon. Google's
        [Choose a model](https://antigravity.google/docs/models/) retires Argon and 3.8 Flash on
        2026-11-30; after that the same rows give an older Flash, Hydrogen ("fast, everyday") and
        Carbon. Whether Neon ranks above Carbon is not stated there, so Carbon stays first.
      - Cursor: Composer, Auto, then its Grok 4 flagship, from
        [Available models](https://cursor.com/help/models-and-usage/available-models).
      - Kiro: Haiku, Auto, Opus, by its credit prices
        ([Available models](https://kiro.dev/docs/models/available-models/)): Auto is the
        baseline, Haiku a fraction of it, Opus about twice.
      - Grok Build: its own default for Everyday and Powerful, a "fast" variant for Quick. No
        official list was found; `grok models` prints the account's.
      - Muse has one model family, so all three levels are its default. OpenCode, Pi and fx
        resell other makers' models and are read by the same family names.
        Keeping it current (2026-11-25): the table is data, `majordome-model-levels.json` beside
        the code that ships the same copy. A server downloads it from the repository's `main`
        once an hour and keeps it only when it is well formed and its date is newer; it sends its
        table to the apps with the rest of its settings, so the computer, the phone and the
        server agree. A change to the table therefore needs a push, not a release. A weekly
        GitHub job compares the table with T3 Code's list of current models and opens an issue
        when a current model is at no level or a level has no current model; it changes nothing
        itself. Cursor, Kiro and Grok Build are not in that list and are checked by hand.
