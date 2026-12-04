# 0012: A topic's documents live in its folder, in git

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

**A topic's documents live in its folder, in git like notes** (a bill, a lease scan), up to 25 MB
each, with no git-lfs and no gitignore: one place to look, one backup, and the agent reads them
like any file. Anything that is not Markdown in the folder is a "file"; the Files card in the
topic's conversation lists them. The costs are accepted: about twice the disk (the working file
plus its copy in history), deleting a file frees nothing, and backups grow. So the card warns
once history passes about 1 GB, and nightly folder and Drive copies are kept 5 deep, not 14.
Sensitive ones go to Tier B instead ("Keep private"), linked to the topic but outside the vault.
Larger files still stay in your file store, and notes link to them.
