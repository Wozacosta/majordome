# Release Runbook

> For maintainers. Using Majordome? See [docs/user](../user/).

## Majordome releases

`.github/workflows/majordome-release.yml` builds the macOS app for Apple silicon (the Intel build
is switched off for now), signs and
notarizes it, and publishes `Majordome-<version>-<arch>.dmg`, the zips and the update feed
(`latest-mac.yml`) as a GitHub Release of `Wozacosta/majordome`. Installed apps check that
repository's latest release for updates. The workflow publishes nothing else: no web app, Windows
or Linux build. The `obrain` npm package is published by hand, see [obrain](#obrain).

To ship, run **Majordome ship** from the Actions tab, or:

```sh
gh workflow run majordome-ship.yml -R Wozacosta/majordome   # -f version=0.11.0 to choose it
```

It waits until `main` is green (CI, First run and Majordome scenarios), names `CHANGELOG.md`'s
`## Next` section after the next patch version, commits that, tags it and pushes both with the
`SHIP_DEPLOY_KEY` deploy key: a tag pushed with the workflow's own token would start nothing. It
does nothing when `main` is already released, and fails when `## Next` is missing or empty.

The tag starts **Majordome release** and **Container image**, as a tag pushed by hand does. When
the release succeeds, **Majordome deploy** moves the apps in the `MAJORDOME_FLY_APPS` variable
(the owner's own servers; `FLY_API_TOKEN` is a deploy token for them) to the release's image by
digest and writes the version each reports in its summary; run it by hand with a version to
redeploy. Customers' servers update each night through the broker, the OVH server pulls the new
image every 15 minutes (a cron line on it, `majordome-self-update`), installed Mac apps get it
from their updater, and phones from `vp run mobile:ship`.

Pushing a tag by hand still works: tag the changelog commit once the commit before it is green,
which `scripts/ci-wait.sh <ref>` waits for (never a loop of your own).

The tag sets the app's version; nothing is committed back. Installed apps only move to a higher
version, and a version with a suffix (`0.2.0-beta.1`) becomes a prerelease they never see. For a
build on your own Mac, see [Desktop artifacts](./00_development.md#desktop-artifacts).

Repository secrets (Settings → Secrets and variables → Actions):

- `CSC_LINK`: your Developer ID Application certificate with its private key, exported from
  Keychain Access as a `.p12`, then `base64 -i certificate.p12 | pbcopy`. Creating the
  certificate needs the Account Holder role of a paid Apple Developer membership.
- `CSC_KEY_PASSWORD`: the password you chose for that `.p12`.
- `APPLE_API_KEY`: the text of the `.p8` file of an App Store Connect API team key (Users and
  Access → Integrations → Team Keys, Developer access), used to notarize.
- `APPLE_API_KEY_ID` and `APPLE_API_ISSUER`: that key's ID and the issuer ID above the list.
- `MAJORDOME_GOOGLE_CLIENT_ID` and `MAJORDOME_GOOGLE_CLIENT_SECRET` (optional): the Google OAuth
  client (TVs and limited-input devices) baked into the build for Google Drive backup. Without
  them, Drive backup says it isn't set up; a server's environment still overrides them.

Set all five signing secrets or none. With none, the build is signed ad hoc and the release stays
a draft, which is enough to test the workflow. Majordome needs no `APPLE_TEAM_ID` and no
`MACOS_PROVISIONING_PROFILE`: those only add T3 Connect's passkey entitlements, and the build
signs with Developer ID alone when neither is set.

The rest of this page describes T3 Code's own pipeline (`release.yml` and the workflows it
calls), kept for upstream merges. It skips itself outside `pingdotgg/t3code`.

### obrain

`packages/obrain` is the only source of the `obrain` npm package (`npx obrain`). No workflow
publishes it. After changing it, set `version` in its `package.json` and `package-lock.json` to
today's date (`2026.11.22`), then from `packages/obrain` run `npm test`, `npm pack --dry-run` to
read the file list, and `npm publish`. Run `vp run starter-notes:sync` in `apps/server` in the
same commit: it updates new notes folders and, through `retired`, older ones whose built-in skills
are untouched.

Unified release workflow: `.github/workflows/release.yml`. Beta is a product label, not a release channel—channels remain `stable` and `nightly` (plus `preview` for maintainer test builds).

## Channels and triggers

- **Stable (`channel=stable` on `main`, or pushing a `vX.Y.Z` tag):** Manual dispatch promotes the **latest published nightly commit** (not `main` HEAD) using its base version unless overridden. Pushing a `vX.Y.Z` tag ships that exact commit. Finalization commits version bumps to `main` using `RELEASE_APP_ID` / `RELEASE_APP_PRIVATE_KEY`.
- **Nightly (scheduled every 30 min when new commits exist and >=6 h elapsed, or manual `channel=nightly` on `main`):** Publishes a GitHub prerelease, `nightly` desktop updater channel, `nightly` npm dist-tag, hosted `nightly` web alias, and marketing site. Does not bump versions on `main`.
  - Pause/resume automatic nightlies: `gh variable set PAUSE_NIGHTLY -b true -R pingdotgg/t3code` / `gh variable delete PAUSE_NIGHTLY -R pingdotgg/t3code`.
- **Preview (`channel=preview`, any branch—default dispatch channel):** Exercises build, signing, notarization, and smoke tests into a **draft** GitHub release and skips npm, web, AUR, and announcements. **Never publish a preview draft or push a test tag**—there is no dry-run tag path (any non-nightly `v*` tag publishes stable), and published preview tags hide nightlies from the update feed. Rebase onto `main` before dispatching `preview`.
- **PR macOS previews:** Applying the `preview:mac` label triggers a two-workflow split (`desktop-macos-preview.yml` builds the untrusted JS bundle; `desktop-macos-preview-publish.yml` checks author trust against `main`'s `.github/VOUCHED.td`, packages/signs using `main`, and publishes to rolling `desktop-preview`). One-shot per commit; label is removed automatically.

## Critical release invariants

- **Server self-update ordering:** Connected servers update to the exact client version by downloading the GitHub Release CLI archive (or `npx t3@<version>`). Keep the release graph order strictly: `release` (CLI archives + `SHA256SUMS` + desktop installers) → `publish_cli` (`t3` npm launcher) → `deploy_web` (hosted channel alias). Never publish clients before the archives and npm launcher exist.
- **Standalone CLI archives & Node pin:** `engines.node` in root `package.json` must stay exact (Node SEA builds reject mismatches). There is no macOS x64 CLI archive (SEA is unsupported there; x64 desktop uses Electron).
- **Smoke fixture:** `scripts/fixtures/desktop-launch` is intentionally an old SQLite snapshot to verify forward migrations on packaged builds—never regenerate it on schema changes.
- **Hosted web & marketing:** Vercel Git auto-deployments stay disabled (`apps/{web,marketing}/vercel.ts`). Releases build with `--skip-domain` and alias `app.t3.codes` / `latest.app.t3.codes` (stable) or `nightly.app.t3.codes` + marketing (nightly) only after publication.

## Update feed

Nightly installs check `releases.atom` (the 10 newest git tags), then the `update-feed` release's `nightly.json` pointer, then the GitHub API as fallback. **Never delete the `update-feed` release.**

- If `Check the update feed` fails because stray/preview tags pushed the newest nightly out of `releases.atom`, delete the unneeded tags (`git push origin :refs/tags/<tag>`—converting a release to draft keeps its tag).
- **To pull a bad nightly:** delete its release and tag, run `gh release delete-asset update-feed nightly.json` (so installs fall back until the next tick rewrites it), and move npm's `nightly` dist-tag back with `npm dist-tag add t3@<last-good> nightly`.

## T3 Connect relay deployment

`.github/workflows/deploy-relay.yml` deploys Alchemy stage `prod` on every push to `main`. See [infra/relay/README.md](../../infra/relay/README.md#deployment-ci) for required variables/secrets. Keep `.env.example` in sync with `production` public identifiers so preview builds work off non-`main` branches. After editing a secret/variable, manually run **Deploy T3 Connect relay** (with `force` unchecked).

Labeling a same-repo PR `relay:preview` deploys stage `pr-<number>` (cleaned up on unlabel/close).

### Managed tunnel cleanup rollout

`RELAY_TUNNEL_CLEANUP_MODE` and `RELAY_LEGACY_TUNNEL_CLEANUP_MODE` accept `off` (default), `dry-run`, or `enabled` and take effect on the next relay deploy (without `force`). Monitor `relay.managed_endpoint_reaper.sweep` spans in Axiom. To stop cleanup during an incident, set the mode to `off` and redeploy the relay.

## Mobile releases

- **iOS TestFlight / App Store:** Merges to `main` publish compatible OTAs and build TestFlight prereleases (`testflight` profile at `3.0.0`). To cut an App Store build, dispatch **Mobile EAS Production** (`mode=build`, `profile=production`, `platform=ios`, explicit version). Before shipping `3.0.0` to the App Store, advance `build.testflight.env.T3CODE_MOBILE_VERSION` in `apps/mobile/eas.json` to the next unreleased major.
- **Android APK mirror:** `.github/workflows/mobile-android-apk.yml` polls Google Play Alpha hourly and mirrors new Play-signed universal APKs to `android-beta-<build-number>` prereleases (`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`). Nightlies attach the latest internal-testing APK when available.

## Windows payload topology and update validation

Windows packages the bundled server and its unpacked native modules in `resources/server.asar` (+ `server.asar.unpacked`) and embeds the matching-architecture Linux CLI archive as `resources/wsl-runtime.tar.gz` + SHA-256 sidecar (passed via `--wsl-runtime`). Avoid whole-package smart unpacking (keeps unpacked file counts and NSIS differential blockmaps bounded). `scripts/build-desktop-artifact.ts` enforces all structural, native-load, and WSL archive checks at build time.

## One-time credentials setup

### npm OIDC trusted publishing

Configure `t3` on npm with GitHub Actions Trusted Publishing for `.github/workflows/release.yml` (the workflow publishes only the `t3` launcher tarball via `npm publish --provenance`). Set the publisher's environment to `production`, which `publish_cli` declares.

### Apple signing and notarization (macOS)

- **Secrets:** `CSC_LINK` (base64 `.p12`), `CSC_KEY_PASSWORD`, `APPLE_API_KEY` (raw `.p8`), `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`, `MACOS_PROVISIONING_PROFILE` (base64 profile for `com.t3tools.t3code` with Associated Domains).
- **Variables:** `APPLE_TEAM_ID`, optional `CLERK_PASSKEY_RP_DOMAINS`.
- The packager only enables passkey entitlements (`keychain-access-groups`, `com.apple.developer.web-browser.public-key-credential`) present in the provisioning profile; regenerate and re-upload `MACOS_PROVISIONING_PROFILE` after Apple approves managed capabilities. Complete Clerk AASA setup per [Connect setup](./02_connect-setup.md#desktop-passkeys).

### Azure Trusted Signing (Windows)

Set secrets `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TRUSTED_SIGNING_ENDPOINT`, `AZURE_TRUSTED_SIGNING_ACCOUNT_NAME`, `AZURE_TRUSTED_SIGNING_CERTIFICATE_PROFILE_NAME`, and `AZURE_TRUSTED_SIGNING_PUBLISHER_NAME` with an Entra service principal granted Trusted Signing permissions.

## Ongoing stable release checklist

1. Verify the latest nightly (desktop launch, `npm view t3@<version> version`, remote server update + DB migration smoke test).
2. Dispatch **Release** on `main` with `channel=stable` (leave `version` blank unless overriding the nightly's base version).
3. Confirm `Resolve release commit` matches the verified nightly, then verify `release` → `publish_cli` → `deploy_web` all succeed.
4. Smoke-test the published artifacts.
