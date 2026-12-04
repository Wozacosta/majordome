# What already exists

Majordome's building blocks, each with the code that owns it, the guide a person reads and the
decision behind it. Look here before you build something: most requests are a new use of one of
these, not a new thing. Add a row when you add a building block, in the same change.

Server code is in `apps/server/src/majordome/`, the computer's screens in
`apps/web/src/components/majordome/`, the phone's in `apps/mobile/src/majordome/`, and the tools
the assistant calls in `apps/server/src/mcp/toolkits/`.

## Notes and memory

| Building block                  | Code                                                                                                                                                     | Guide                                   | Decision                                            |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------- |
| The notes folder and its config | [vaultConfig.ts](../../apps/server/src/majordome/vaultConfig.ts), [MajordomeVaultService.ts](../../apps/server/src/majordome/MajordomeVaultService.ts)   |                                         | [0006](../decisions/0006-obsidian-is-optional.md)   |
| What every chat starts with     | [vaultContext.ts](../../apps/server/src/majordome/vaultContext.ts)                                                                                       | [Memory](../user/memory.md)             | [0007](../decisions/0007-memory-layers.md)          |
| About you (`me.md`)             | [meNote.ts](../../apps/server/src/majordome/meNote.ts)                                                                                                   | [About you](../user/about-you.md)       | [0008](../decisions/0008-about-you.md)              |
| Tidy my memory                  | [memoryPass.ts](../../apps/server/src/majordome/memoryPass.ts)                                                                                           | [Memory](../user/memory.md)             | [0007](../decisions/0007-memory-layers.md)          |
| Search in the notes             | [MajordomeNotesSearch.ts](../../apps/server/src/majordome/MajordomeNotesSearch.ts), [notesIndex.ts](../../apps/server/src/majordome/notesIndex.ts)       | [Searching](../user/notes-search.md)    | [0007](../decisions/0007-memory-layers.md)          |
| Topics                          | [MajordomeTopics.ts](../../apps/server/src/majordome/MajordomeTopics.ts), [vaultTopics.ts](../../apps/server/src/majordome/vaultTopics.ts)               |                                         | [0016](../decisions/0016-topics.md)                 |
| A topic's files                 | [MajordomeTopicFiles.ts](../../apps/server/src/majordome/MajordomeTopicFiles.ts)                                                                         |                                         | [0012](../decisions/0012-topic-documents.md)        |
| Key facts                       | [MajordomeKeyFacts.ts](../../apps/server/src/majordome/MajordomeKeyFacts.ts)                                                                             | [Key facts](../user/key-facts.md)       |                                                     |
| To-dos and the day's note       | [MajordomeTodos.ts](../../apps/server/src/majordome/MajordomeTodos.ts), [MajordomeDailyNotes.ts](../../apps/server/src/majordome/MajordomeDailyNotes.ts) |                                         |                                                     |
| Reading list                    | [MajordomeReadingList.ts](../../apps/server/src/majordome/MajordomeReadingList.ts)                                                                       | [Reading list](../user/reading-list.md) |                                                     |
| Skills the owner keeps          | [MajordomeSkills.ts](../../apps/server/src/majordome/MajordomeSkills.ts), [vaultSkills.ts](../../apps/server/src/majordome/vaultSkills.ts)               | [Skills](../user/skills.md)             | [0014](../decisions/0014-skills-the-owner-keeps.md) |

## What the assistant does by itself

| Building block                    | Code                                                                                                                                                         | Guide                                             | Decision                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------ |
| One commit per run, history, undo | [VaultCommitReactor.ts](../../apps/server/src/majordome/VaultCommitReactor.ts), [vaultHistory.ts](../../apps/server/src/majordome/vaultHistory.ts)           | [Activity](../user/activity-log.md)               | [0013](../decisions/0013-one-commit-per-run.md)        |
| Routines and reminders            | [MajordomeRoutines.ts](../../apps/server/src/majordome/MajordomeRoutines.ts), [defaultRoutines.ts](../../apps/server/src/majordome/defaultRoutines.ts)       | [Routines](../user/routines.md)                   | [0027](../decisions/0027-routines.md)                  |
| Limits on unattended runs         | [RoutineLimits.ts](../../apps/server/src/majordome/RoutineLimits.ts), [RoutineRunLedger.ts](../../apps/server/src/majordome/RoutineRunLedger.ts)             | [Routines](../user/routines.md)                   | [0040](../decisions/0040-routine-run-limits.md)        |
| The inbox watcher                 | [inboxWatcher.ts](../../apps/server/src/majordome/inboxWatcher.ts)                                                                                           | [Routines](../user/routines.md)                   | [0027](../decisions/0027-routines.md)                  |
| Which server runs routines        | [vaultRunner.ts](../../apps/server/src/majordome/vaultRunner.ts)                                                                                             |                                                   | [0039](../decisions/0039-one-routine-runner.md)        |
| A card that asks the owner        | [MajordomeApprovals.ts](../../apps/server/src/majordome/MajordomeApprovals.ts), [ownerRequestCards.ts](../../apps/server/src/majordome/ownerRequestCards.ts) |                                                   | [0033](../decisions/0033-assistant-sets-the-app-up.md) |
| Settings changed by asking        | [settingsChanges.ts](../../apps/server/src/majordome/settingsChanges.ts), [MajordomeSettings.ts](../../apps/server/src/majordome/MajordomeSettings.ts)       | [Set up by asking](../user/assistant-settings.md) | [0033](../decisions/0033-assistant-sets-the-app-up.md) |
| What the assistant has, drawn     | [chatSetup.ts](../../apps/server/src/majordome/chatSetup.ts), [chatSetupPage.ts](../../apps/server/src/majordome/chatSetupPage.ts)                           |                                                   | [0015](../decisions/0015-what-the-assistant-has.md)    |
| Tell me when                      | [AgentNotify.ts](../../apps/server/src/majordome/AgentNotify.ts)                                                                                             | [Phone](../user/phone-and-notifications.md)       | [0026](../decisions/0026-notifications.md)             |

## Keys, documents and apps

| Building block    | Code                                                                                                                                                                             | Guide                                             | Decision                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------- |
| Saved keys        | [MajordomeSavedKeys.ts](../../apps/server/src/majordome/MajordomeSavedKeys.ts)                                                                                                   | [Secrets](../user/secrets.md)                     | [0032](../decisions/0032-saved-keys.md)             |
| Private documents | [MajordomePrivateDocuments.ts](../../apps/server/src/majordome/MajordomePrivateDocuments.ts), [privateDocumentStore.ts](../../apps/server/src/majordome/privateDocumentStore.ts) | [Private documents](../user/private-documents.md) | [0031](../decisions/0031-secrets-in-three-tiers.md) |
| Connect an app    | [MajordomeConnectors.ts](../../apps/server/src/majordome/MajordomeConnectors.ts), [connections/](../../apps/server/src/majordome/connections)                                    | [Connect an app](../user/connect-apps.md)         |                                                     |

## Servers, phone and accounts

| Building block               | Code                                                                                                                                                                                                                       | Guide                                       | Decision                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------- |
| Back up my brain             | [MajordomeBackup.ts](../../apps/server/src/majordome/MajordomeBackup.ts), [githubBackup.ts](../../apps/server/src/majordome/githubBackup.ts), [vaultFolderBackup.ts](../../apps/server/src/majordome/vaultFolderBackup.ts) | [Backup](../user/backup.md)                 | [0023](../decisions/0023-backup.md)                     |
| The owner's edits saved      | [vaultAutosave.ts](../../apps/server/src/majordome/vaultAutosave.ts), [vaultSecretScan.ts](../../apps/server/src/majordome/vaultSecretScan.ts)                                                                             | [Backup](../user/backup.md)                 | [0044](../decisions/0044-your-edits-are-saved.md)       |
| Two machines in step         | [MajordomePeerSync.ts](../../apps/server/src/majordome/MajordomePeerSync.ts), [vaultSync.ts](../../apps/server/src/majordome/vaultSync.ts)                                                                                 |                                             | [0022](../decisions/0022-machines-in-step.md)           |
| A server set up from the app | [MajordomeServerMove.ts](../../apps/server/src/majordome/MajordomeServerMove.ts), [serverMovePlan.ts](../../apps/server/src/majordome/serverMovePlan.ts)                                                                   | [Your servers](../user/always-on-server.md) | [0029](../decisions/0029-server-from-the-app.md)        |
| The phone's address          | [AnywhereAddress.ts](../../apps/server/src/majordome/AnywhereAddress.ts), [infra/broker](../../infra/broker)                                                                                                               | [Phone](../user/phone-and-notifications.md) | [0024](../decisions/0024-phone-access.md)               |
| Notifications                | [PushReactor.ts](../../apps/server/src/majordome/PushReactor.ts), [pushDecision.ts](../../apps/server/src/majordome/pushDecision.ts), [PhonePushRelay.ts](../../apps/server/src/majordome/PhonePushRelay.ts)               | [Phone](../user/phone-and-notifications.md) | [0026](../decisions/0026-notifications.md)              |
| The Majordome account        | [MajordomeAccount.ts](../../apps/server/src/majordome/MajordomeAccount.ts), [accountToken.ts](../../apps/server/src/majordome/accountToken.ts)                                                                             | [Your account](../user/account.md)          | [0025](../decisions/0025-accounts-are-identity-only.md) |

## AI accounts

| Building block                 | Code                                                                                                                                                   | Guide | Decision                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | -------------------------------------------------------- |
| The AIs Majordome names        | `MAJORDOME_AIS` in [majordome.ts](../../packages/shared/src/majordome.ts)                                                                              |       | [0004](../decisions/0004-every-ai-provider.md)           |
| Quick, Everyday, Powerful      | [majordomeModelLevels.ts](../../packages/shared/src/majordomeModelLevels.ts), [modelLevelTable.ts](../../apps/server/src/majordome/modelLevelTable.ts) |       | [0036](../decisions/0036-model-levels.md)                |
| Coding tools hidden from chats | `hidesCodingTools` in [majordome.ts](../../packages/shared/src/majordome.ts), [hiddenTools.ts](../../apps/server/src/majordome/hiddenTools.ts)         |       | [0002](../decisions/0002-hard-fork-of-t3-code.md)        |
| Starter notes and skills       | [packages/obrain](../../packages/obrain), [starterNotes.ts](../../apps/server/src/majordome/starterNotes.ts)                                           |       | [0003](../decisions/0003-obrain-is-part-of-majordome.md) |

## Testing what you built

| Building block                  | Code                                         | Guide                                                         |
| ------------------------------- | -------------------------------------------- | ------------------------------------------------------------- |
| A throwaway copy of the app     | [scripts/first-run](../../scripts/first-run) | [First-run tests](../operations/first-run-tests.md)           |
| Checking from a terminal        | `vp run control`                             | [Control](./control.md)                                       |
| End-to-end scenarios            | `vp run scenarios:prove`                     | [Majordome's scenarios](../operations/majordome-scenarios.md) |
| How a real model uses the tools | [evals](../../evals)                         | [Evals](../../evals/README.md)                                |
