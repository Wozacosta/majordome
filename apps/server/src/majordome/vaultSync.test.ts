import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import * as ServerConfig from "../config.ts";
import * as ProcessRunner from "../processRunner.ts";
import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";
import { findGitleaks } from "./vaultSecretScan.ts";
import {
  backgroundSshCommand,
  githubHttpsUrl,
  gitRemoteTransport,
  remoteHost,
  remoteWebUrl,
  resolveVaultRemote,
  syncVault,
} from "./vaultSync.ts";
import {
  cloneElsewhere,
  commitAll,
  FAKE_GITHUB_TOKEN,
  gitIn,
  makeVault,
  remoteMain,
} from "./vaultTestRepos.ts";

const testLayer = Layer.mergeAll(GitVcsDriver.layer, ProcessRunner.layer).pipe(
  Layer.provideMerge(ServerConfig.layerTest(process.cwd(), { prefix: "majordome-sync-" })),
  Layer.provideMerge(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
);

const sync = (root: string, gitleaks: string | null = null) =>
  Effect.gen(function* () {
    const remote = yield* resolveVaultRemote({ cwd: root, preferred: null });
    assert.isNotNull(remote);
    return yield* syncVault({
      cwd: root,
      transport: yield* gitRemoteTransport({ cwd: root, remote: remote! }),
      gitleaks,
      machineName: "Mac",
      today: "2026-11-17",
    });
  });

it.layer(testLayer)("syncVault", (it) => {
  it.effect("sends saved changes to the remote", () =>
    Effect.gen(function* () {
      const { root, bare, fs } = yield* makeVault({ remote: true });
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes tea\n- Reads at night\n");
      yield* commitAll(root, "Your edits");

      assert.deepStrictEqual(yield* sync(root), { status: "synced", pushed: true, keptBoth: [] });
      assert.equal(yield* remoteMain(bare!), yield* gitIn(root, ["rev-parse", "HEAD"]));
      assert.deepStrictEqual(yield* sync(root), { status: "synced", pushed: false, keptBoth: [] });
    }),
  );

  it.effect("puts this computer's changes on top of what arrived from elsewhere", () =>
    Effect.gen(function* () {
      const { root, bare, fs } = yield* makeVault({ remote: true });
      const elsewhere = yield* cloneElsewhere(bare!);
      yield* fs.writeFileString(`${elsewhere}/trips.md`, "- Berlin\n");
      yield* commitAll(elsewhere, "Your edits");
      yield* gitIn(elsewhere, ["push", "--quiet"]);
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes tea\n- Reads at night\n");
      yield* commitAll(root, "Your edits");

      assert.deepStrictEqual(yield* sync(root), { status: "synced", pushed: true, keptBoth: [] });
      assert.equal(yield* fs.readFileString(`${root}/trips.md`), "- Berlin\n");
      assert.equal(yield* gitIn(root, ["rev-list", "--count", "--merges", "HEAD"]), "0");
      assert.equal(yield* remoteMain(bare!), yield* gitIn(root, ["rev-parse", "HEAD"]));
    }),
  );

  it.effect("keeps both versions of a note changed in two places, and both machines agree", () =>
    Effect.gen(function* () {
      const { root, bare, fs } = yield* makeVault({ remote: true });
      const elsewhere = yield* cloneElsewhere(bare!);
      yield* fs.writeFileString(`${elsewhere}/memory.md`, "- Likes coffee\n");
      yield* commitAll(elsewhere, "Your edits");
      yield* gitIn(elsewhere, ["push", "--quiet"]);
      // Two saves here touch the note, so the second meets the first's outcome.
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes green tea\n");
      yield* commitAll(root, "Your edits");
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes green tea\n- Reads at night\n");
      yield* fs.writeFileString(`${root}/trips.md`, "- Berlin\n");
      yield* commitAll(root, "Your edits");

      const copy = "memory (version from Mac, 2026-11-17).md";
      assert.deepStrictEqual(yield* sync(root), {
        status: "synced",
        pushed: true,
        keptBoth: [{ path: "memory.md", copy }],
      });
      assert.equal(yield* fs.readFileString(`${root}/memory.md`), "- Likes coffee\n");
      assert.equal(
        yield* fs.readFileString(`${root}/${copy}`),
        "- Likes green tea\n- Reads at night\n",
      );
      assert.equal(yield* fs.readFileString(`${root}/trips.md`), "- Berlin\n");
      assert.equal(yield* gitIn(root, ["status", "--porcelain"]), "");
      assert.isFalse(yield* fs.exists(`${root}/.git/rebase-merge`));
      assert.equal(yield* gitIn(root, ["rev-list", "--count", "--merges", "HEAD"]), "0");
      assert.equal(yield* remoteMain(bare!), yield* gitIn(root, ["rev-parse", "HEAD"]));

      // A later clash the same day does not write over the copy that is already there.
      yield* gitIn(elsewhere, ["pull", "--quiet", "--rebase"]);
      yield* fs.writeFileString(`${elsewhere}/memory.md`, "- Likes espresso\n");
      yield* commitAll(elsewhere, "Your edits");
      yield* gitIn(elsewhere, ["push", "--quiet"]);
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes matcha\n");
      yield* commitAll(root, "Your edits");
      const second = "memory (version from Mac, 2026-11-17) 2.md";
      assert.deepStrictEqual(yield* sync(root), {
        status: "synced",
        pushed: true,
        keptBoth: [{ path: "memory.md", copy: second }],
      });
      assert.equal(yield* fs.readFileString(`${root}/${second}`), "- Likes matcha\n");
      assert.equal(
        yield* fs.readFileString(`${root}/${copy}`),
        "- Likes green tea\n- Reads at night\n",
      );
    }),
  );

  it.effect("takes what arrived for Majordome's own files, with no second copy", () =>
    Effect.gen(function* () {
      const { root, bare, fs } = yield* makeVault({ remote: true });
      const elsewhere = yield* cloneElsewhere(bare!);
      yield* fs.writeFileString(`${elsewhere}/.majordome/runner`, "server\n");
      yield* commitAll(elsewhere, "Your edits");
      yield* gitIn(elsewhere, ["push", "--quiet"]);
      yield* fs.writeFileString(`${root}/.majordome/runner`, "mac\n");
      yield* commitAll(root, "Your edits");

      assert.deepStrictEqual((yield* sync(root)).status, "synced");
      assert.equal(yield* fs.readFileString(`${root}/.majordome/runner`), "server\n");
      assert.deepStrictEqual(yield* fs.readDirectory(`${root}/.majordome`), [
        "config.json",
        "runner",
      ]);
      assert.equal(yield* gitIn(root, ["status", "--porcelain"]), "");
    }),
  );

  it.effect("an edit wins over a delete, whichever machine made it", () =>
    Effect.gen(function* () {
      const { root, bare, fs } = yield* makeVault({ remote: true });
      yield* fs.writeFileString(`${root}/trips.md`, "- Berlin\n");
      yield* commitAll(root, "Your edits");
      yield* gitIn(root, ["push", "--quiet"]);
      const elsewhere = yield* cloneElsewhere(bare!);
      yield* fs.remove(`${elsewhere}/memory.md`);
      yield* fs.writeFileString(`${elsewhere}/trips.md`, "- Berlin\n- Porto\n");
      yield* commitAll(elsewhere, "Your edits");
      yield* gitIn(elsewhere, ["push", "--quiet"]);
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes green tea\n");
      yield* fs.remove(`${root}/trips.md`);
      yield* commitAll(root, "Your edits");

      assert.deepStrictEqual(yield* sync(root), { status: "synced", pushed: true, keptBoth: [] });
      assert.equal(yield* fs.readFileString(`${root}/memory.md`), "- Likes green tea\n");
      assert.equal(yield* fs.readFileString(`${root}/trips.md`), "- Berlin\n- Porto\n");
      assert.equal(yield* gitIn(root, ["status", "--porcelain"]), "");
      assert.equal(yield* remoteMain(bare!), yield* gitIn(root, ["rev-parse", "HEAD"]));
    }),
  );

  it.effect("does not send a commit that holds a possible secret", () =>
    Effect.gen(function* () {
      const gitleaks = yield* findGitleaks();
      // gitleaks is part of the dev setup; without it there is no scan to test.
      if (gitleaks === null) return;
      const { root, bare, fs } = yield* makeVault({ remote: true });
      const remoteHead = yield* remoteMain(bare!);
      yield* fs.writeFileString(`${root}/keys.md`, `token: ${FAKE_GITHUB_TOKEN}\n`);
      yield* commitAll(root, "majordome: Saved a key");

      assert.deepStrictEqual(yield* sync(root, gitleaks), { status: "secret", files: ["keys.md"] });
      assert.equal(yield* remoteMain(bare!), remoteHead);
    }),
  );

  it.effect("scans history for a new remote once, even when the first push fails", () =>
    Effect.gen(function* () {
      const { root, fs } = yield* makeVault();
      yield* fs.writeFileString(`${root}/memory.md`, "- Likes tea\n- Reads at night\n");
      yield* commitAll(root, "Your edits");
      const bare = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-remote-" });
      yield* gitIn(root, ["init", "--quiet", "--bare", "-b", "main", bare]);
      yield* gitIn(root, ["remote", "add", "origin", bare]);
      yield* fs.writeFileString(`${bare}/hooks/pre-receive`, "#!/bin/sh\nexit 1\n");
      yield* fs.chmod(`${bare}/hooks/pre-receive`, 0o755);
      // Records what each scan covers and finds nothing.
      const scans = `${bare}.scans`;
      const gitleaks = `${bare}.gitleaks`;
      yield* fs.writeFileString(
        gitleaks,
        `#!/bin/sh\nwhile [ "$1" != "--log-opts" ]; do shift; done\necho "$2" >> "${scans}"\n`,
      );
      yield* fs.chmod(gitleaks, 0o755);

      assert.equal((yield* sync(root, gitleaks)).status, "failed");
      yield* fs.remove(`${bare}/hooks/pre-receive`);
      const firstHead = yield* gitIn(root, ["rev-parse", "HEAD"]);
      assert.deepStrictEqual(yield* sync(root, gitleaks), {
        status: "synced",
        pushed: true,
        keptBoth: [],
      });
      yield* fs.writeFileString(`${root}/trips.md`, "- Berlin\n");
      yield* commitAll(root, "Your edits");
      assert.deepStrictEqual(yield* sync(root, gitleaks), {
        status: "synced",
        pushed: true,
        keptBoth: [],
      });

      assert.deepStrictEqual((yield* fs.readFileString(scans)).trim().split("\n"), [
        firstHead,
        `${yield* gitIn(root, ["rev-parse", "HEAD"])} --not refs/remotes/origin/main refs/majordome/secret-scanned`,
      ]);
    }),
  );

  it.effect("waits for unsaved edits instead of syncing around them", () =>
    Effect.gen(function* () {
      const { root, fs } = yield* makeVault({ remote: true });
      yield* fs.writeFileString(`${root}/memory.md`, "- Unsaved\n");
      assert.deepStrictEqual(yield* sync(root), { status: "skipped", reason: "unsaved-changes" });
    }),
  );
});

it("names where a remote lives", () => {
  assert.equal(remoteHost("git@github.com:someone/brain.git"), "github.com");
  assert.equal(remoteHost("https://github.com/someone/brain.git"), "github.com");
  assert.equal(remoteHost("ssh://me@vps.example.com/srv/brain.git"), "vps.example.com");
  assert.isNull(remoteHost("/srv/brain.git"));
  assert.equal(
    remoteWebUrl("git@github.com:someone/brain.git"),
    "https://github.com/someone/brain",
  );
  assert.isNull(remoteWebUrl("ssh://me@vps.example.com/srv/brain.git"));
});

it("turns a GitHub SSH address into the HTTPS one, and nothing else", () => {
  assert.equal(
    githubHttpsUrl("git@github.com:someone/brain.git"),
    "https://github.com/someone/brain.git",
  );
  assert.equal(
    githubHttpsUrl("ssh://git@github.com/someone/brain"),
    "https://github.com/someone/brain.git",
  );
  assert.isNull(githubHttpsUrl("https://github.com/someone/brain.git"));
  assert.isNull(githubHttpsUrl("ssh://me@vps.example.com/srv/brain.git"));
  assert.isNull(githubHttpsUrl("/srv/github.com/someone/brain.git"));
});

it("never lets a background sync wait on an SSH agent prompt", () => {
  assert.equal(
    backgroundSshCommand({ hasKeyFile: true }),
    "ssh -o BatchMode=yes -o ConnectTimeout=20 -o IdentityAgent=none",
  );
  // Without a key file the agent is the only way in, so it stays, but nothing waits for input.
  assert.equal(
    backgroundSshCommand({ hasKeyFile: false }),
    "ssh -o BatchMode=yes -o ConnectTimeout=20",
  );
});
