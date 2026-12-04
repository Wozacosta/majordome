# 0023: Back up my brain: GitHub or an encrypted folder

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

**Back up my brain** offers two choices: connect GitHub (device sign-in, Majordome creates a private
repo) or choose a folder (iCloud Drive, Dropbox, USB), which gets a nightly `age`-encrypted
`git bundle`. A secret scan (gitleaks) runs before every backup and pauses it on a hit. iCloud
Drive comes next (2026-11-23) as a named choice that fills in the folder, offered only when the
backup runs on a Mac: Apple gives a server no way to write to it. Google Drive comes after, for
notes that live on a server: the same encrypted bundle, with the limited `drive.file` permission
(needs a Google OAuth app registration).

**Your edits are saved too.** Every 5 minutes Majordome commits the owner's own edits as "Your
edits", authored by the owner, after a gitleaks check. It replaces `brain-sync`.

**GitHub backup** is an optional off-site copy, not how machines stay in step. It uses a "Majordome" OAuth app with GitHub's device sign-in (public client id, no
secret) and creates a private `majordome-brain` repo, pushing after every save. OAuth apps can only
ask for the broad `repo` permission; the screen says so. A vault that already pushes somewhere
shows as backed up.

**Folder backup** is a nightly `age`-encrypted `git bundle`, encrypted with a passphrase the owner
chooses, kept in the Keychain and shown once as a recovery phrase to write down. Restoring one
(welcome screen and Back up my brain) always makes a new folder, never writes into one that
exists, and does not keep the passphrase; `age -d` and `git clone` still work without the app.
