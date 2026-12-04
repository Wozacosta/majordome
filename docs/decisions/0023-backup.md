# 0023: Back up my brain: GitHub or an encrypted folder

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

The notes are a git repository on the machine that holds them. They needed a copy somewhere else.
Two machines already stay in step directly ([0022](./0022-machines-in-step.md)), so a backup is a
separate thing: an optional off-site copy, not how machines stay in step.

## Decision

**Back up my brain** offers two choices: connect GitHub, or choose a folder. A secret scan
(gitleaks) runs before every backup and pauses it on a hit.

**GitHub backup**

- Device sign-in, then Majordome creates a private `majordome-brain` repo and pushes after every
  save.
- It uses a "Majordome" OAuth app with GitHub's device sign-in (public client id, no secret).
- OAuth apps can only ask for the broad `repo` permission; the screen says so.
- A vault that already pushes somewhere shows as backed up.

**Folder backup**

- The owner chooses a folder (iCloud Drive, Dropbox, USB). It gets a nightly `age`-encrypted
  `git bundle`.
- The bundle is encrypted with a passphrase the owner chooses, kept in the Keychain and shown once
  as a recovery phrase to write down.
- Restoring one (welcome screen and Back up my brain) always makes a new folder, never writes into
  one that exists, and does not keep the passphrase.
- `age -d` and `git clone` still work without the app.

**Next, as planned on 2026-11-23**

- iCloud Drive as a named choice that fills in the folder, offered only when the backup runs on a
  Mac: Apple gives a server no way to write to it.
- Google Drive after that, for notes that live on a server: the same encrypted bundle, with the
  limited `drive.file` permission (needs a Google OAuth app registration).

What gets backed up includes the owner's own edits, saved every 5 minutes:
[0044-your-edits-are-saved.md](./0044-your-edits-are-saved.md).

## Consequences

- A backup can be read without Majordome: the GitHub copy is an ordinary repo, and a folder copy
  opens with `age -d` and `git clone`.
- The GitHub sign-in asks for more than it needs, the broad `repo` permission, because an OAuth
  app cannot ask for less. The screen says so instead of hiding it.
- The recovery phrase is shown once. A restore does not keep the passphrase.
- A hit from the secret scan pauses the backup until it is dealt with.
- A server cannot write to iCloud Drive, which is why notes that live on a server need another
  place, and why Google Drive was planned.

**Changed since:** Google Drive is built. A server signs in with Google's sign-in for
limited-input devices and the `drive.file` permission, and keeps the copies in a "Majordome
backups" folder it made itself. The nightly bundle is encrypted once and written to the folder
and to Drive (`apps/server/src/majordome/googleDriveApi.ts`,
`apps/server/src/majordome/GoogleDriveAuth.ts`, `apps/server/src/majordome/MajordomeBackup.ts`).

**Changed since:** the folder is picked instead of typed, with one-click buttons for iCloud
Drive, Dropbox, OneDrive and Google Drive when their folders are on the computer (`findCloudFolders`
in `apps/server/src/majordome/vaultFolderBackup.ts`). The folder choice is not offered for notes
on another machine such as a server (`apps/web/src/components/majordome/BackupPage.tsx`). The page
now puts the backup folder first (`CHANGELOG.md`, "Back up my brain puts the easy choice first").

**Changed since:** the passphrase is kept in the Keychain on a Mac and in the server's secret
store elsewhere (`apps/server/src/majordome/BackupPassphraseStore.ts`).

**Changed since:** the secret scan runs when gitleaks is installed. Without it, saving and
syncing go ahead unscanned and the backup screen says so
(`apps/server/src/majordome/vaultSecretScan.ts`).

**Revisit if:** GitHub's device sign-in can ask for one repository instead of the broad `repo`
permission.
