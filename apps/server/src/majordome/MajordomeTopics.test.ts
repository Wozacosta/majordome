import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import {
  DEFAULT_SERVER_SETTINGS,
  MAJORDOME_MOVED_MESSAGE_TEXT_MAX,
  MAJORDOME_MOVED_MESSAGES_MAX,
  MajordomeAdoptTopicConversationInput,
  MajordomeTopicsError,
  type ModelSelection,
  type OrchestrationV2DomainEvent,
  type OrchestrationV2ServerCommand,
  ProjectId,
  TextGenerationError,
  ThreadId,
} from "@t3tools/contracts";
import * as Cause from "effect/Cause";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

import * as ServerConfig from "../config.ts";
import * as EventSink from "../orchestration-v2/EventSink.ts";
import * as ProjectStore from "../orchestration-v2/ProjectStore.ts";
import * as ThreadCommandExecutor from "../orchestration-v2/ThreadCommandExecutor.ts";
import * as ThreadManagementService from "../orchestration-v2/ThreadManagementService.ts";
import * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as TextGeneration from "../textGeneration/TextGeneration.ts";
import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";
import * as MajordomeTopics from "./MajordomeTopics.ts";
import { undoVaultCommit } from "./vaultHistory.ts";
import * as VaultLock from "./VaultLock.ts";

const vaultProject = ProjectId.make("vault-project");
const codeProject = ProjectId.make("code-project");
const model = { instanceId: "replay", model: "replay" } as ModelSelection;

interface FakeThread {
  id: ThreadId;
  projectId: ProjectId;
  title: string;
  archivedAt: string | null;
  settledOverride: "settled" | "active" | null;
  autoSettleDisabledAt: string | null;
  modelSelection: ModelSelection;
  historyOrigin?: "native" | "v1_import";
}

const projectRow = (projectId: ProjectId, workspaceRoot: string) =>
  ({
    projectId,
    title: "Notes",
    workspaceRoot,
    defaultModelSelection: null,
    archivedAt: null,
  }) as unknown as ProjectStore.ProjectRow;

/** A thread store that applies the commands the service sends, and remembers them. */
const fakeThreads = () => {
  const threads = new Map<string, FakeThread>();
  const commands: Array<OrchestrationV2ServerCommand> = [];
  /** Each thread's latest timeline items, oldest first. */
  const timelines = new Map<string, ReadonlyArray<Record<string, unknown>>>();
  /** Message bodies the timeline leaves out. */
  const bodies = new Map<string, string>();
  /** Each thread's messages, as the event sink was given them. */
  const messages = new Map<string, Array<{ role: string; text: string; streaming: boolean }>>();
  const eventSink = Layer.mock(EventSink.EventSinkV2)({
    write: ({ events }) =>
      Effect.sync(() => {
        for (const event of events as ReadonlyArray<OrchestrationV2DomainEvent>) {
          if (event.type === "message.updated") {
            messages.set(event.threadId, [...(messages.get(event.threadId) ?? []), event.payload]);
          } else if (event.type === "thread.metadata-updated") {
            const thread = threads.get(event.threadId);
            if (thread !== undefined && event.payload.historyOrigin !== undefined) {
              thread.historyOrigin = event.payload.historyOrigin;
            }
          }
        }
        return [] as never;
      }),
  });
  const service = Layer.mock(ThreadManagementService.ThreadManagementService)({
    getThreadRecords: (threadId) =>
      Effect.succeed({
        thread: threads.get(threadId),
        messages: messages.get(threadId) ?? [],
      } as never),
    getMessageCount: (threadId) => Effect.succeed(messages.get(threadId)?.length ?? 0),
    getThreadShell: (threadId) => Effect.succeed((threads.get(threadId) ?? null) as never),
    getTimelinePage: (threadId, options) =>
      Effect.sync(() => {
        const items = (timelines.get(threadId) ?? []).slice(-options.limit);
        return {
          items: items.map((item, position) => ({
            position,
            visibility: "local",
            sourceThreadId: threadId,
            sourceItemId: `item-${position}`,
            item,
          })),
          totalItems: items.length,
          hasMore: false,
          hasEarlier: false,
        } as never;
      }),
    getMessagesById: (_threadId, messageIds) =>
      Effect.succeed(
        new Map(messageIds.map((id) => [id, { id, text: bodies.get(id) ?? "" }])) as never,
      ),
    listProjectThreads: () => Effect.succeed([]),
    dispatch: (command) =>
      Effect.sync(() => {
        commands.push(command);
        if (command.type === "thread.create") {
          threads.set(command.threadId, {
            id: command.threadId,
            projectId: command.projectId,
            title: command.title,
            archivedAt: null,
            settledOverride: null,
            autoSettleDisabledAt: null,
            modelSelection: command.modelSelection,
          });
        }
        const thread = "threadId" in command ? threads.get(command.threadId) : undefined;
        if (thread === undefined) return { sequence: commands.length } as never;
        if (command.type === "thread.auto-settle.set") {
          thread.autoSettleDisabledAt = command.enabled ? null : "2026-11-15T09:00:00.000Z";
        } else if (command.type === "thread.archive") {
          thread.archivedAt = "2026-11-15T09:00:00.000Z";
        } else if (command.type === "thread.unsettle") {
          thread.settledOverride = null;
        } else if (command.type === "thread.metadata.update" && command.title !== undefined) {
          thread.title = command.title;
        }
        return { sequence: commands.length } as never;
      }),
  });
  return { threads, commands, timelines, bodies, messages, eventSink, service };
};

const setUp = Effect.fn("test.setUp")(function* (
  options: {
    readonly defaultModel?: ModelSelection | null;
    /** What the model answers when asked for a folder; without it, no provider is ready. */
    readonly folderAnswer?: string;
    /** What the model answers when asked for an icon; without it, no provider is ready. */
    readonly iconAnswer?: string;
    /** What the model answers when asked what deleting a topic's notes would lose. */
    readonly notesAnswer?: string;
  } = {},
) {
  const fs = yield* FileSystem.FileSystem;
  const vault = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-topics-vault-" });
  const code = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-topics-code-" });
  const write = (relativePath: string, text: string) =>
    Effect.gen(function* () {
      const filePath = `${vault}/${relativePath}`;
      yield* fs.makeDirectory(filePath.slice(0, filePath.lastIndexOf("/")), { recursive: true });
      yield* fs.writeFileString(filePath, text);
    });
  yield* write(".majordome/config.json", "{}");
  yield* write(".majordome/runner", "env-nowhere\n");
  yield* write("personal/fitness/log.md", "- Ran 5k\n");
  yield* write("projects/flat-move/visas.md", "# Visas\n");
  yield* write("daily/2026-11-15.md", "- Today\n");
  yield* write("inbox/scan.md", "scan\n");
  yield* write("attachments/scan.png", "png");
  const fake = fakeThreads();
  const prompts: Array<string> = [];
  const roots: Record<string, string> = { [vaultProject]: vault, [codeProject]: code };
  const service = yield* Effect.service(MajordomeTopics.MajordomeTopics).pipe(
    Effect.provide(
      MajordomeTopics.layer.pipe(
        Layer.provide(VaultLock.layer),
        Layer.provide(fake.service),
        Layer.provide(fake.eventSink),
        Layer.provide(
          Layer.mock(ThreadCommandExecutor.ThreadCommandExecutor)({
            withLock: (_threadId, effect) => effect,
          }),
        ),
        Layer.provide(
          Layer.mock(ProjectStore.ProjectStoreV2)({
            get: (projectId) =>
              Effect.succeed(
                roots[projectId] === undefined
                  ? Option.none()
                  : Option.some(projectRow(projectId, roots[projectId]!)),
              ),
          }),
        ),
        Layer.provide(
          Layer.mock(ServerSettings.ServerSettingsService)({
            getSettings: Effect.succeed({
              ...DEFAULT_SERVER_SETTINGS,
              defaultModelSelection:
                options.defaultModel === undefined ? model : options.defaultModel,
            }),
          }),
        ),
        Layer.provide(
          Layer.mock(ProviderRegistry.ProviderRegistry)({ getProviders: Effect.succeed([]) }),
        ),
        Layer.provide(
          Layer.mock(TextGeneration.TextGeneration)({
            generateTranscriptionPostProcessing: (input) => {
              prompts.push(input.prompt);
              const answer = input.prompt.startsWith("Choose the icon")
                ? options.iconAnswer
                : input.prompt.startsWith("The owner of a personal notes app is about to delete")
                  ? options.notesAnswer
                  : options.folderAnswer;
              return answer === undefined
                ? Effect.fail(
                    new TextGenerationError({
                      operation: "generateTranscriptionPostProcessing",
                      detail: "No provider instance registered.",
                    }),
                  )
                : Effect.succeed({ transcription: answer });
            },
          }),
        ),
        Layer.provide(gitLayer),
        Layer.provide(ServerConfig.layerTest(process.cwd(), { prefix: "majordome-topics-" })),
        Layer.provide(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
      ),
    ),
  );
  return { service, fake, vault, fs, prompts, roots };
});

const gitLayer = GitVcsDriver.layer.pipe(
  Layer.provide(ServerConfig.layerTest(process.cwd(), { prefix: "majordome-topics-git-" })),
  Layer.provide(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
);

/** Runs git in the vault as its owner would, and fails the test when git does. */
const gitIn = (cwd: string) => (args: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const git = yield* GitVcsDriver.GitVcsDriver;
    return (yield* git.execute({
      operation: "test.git",
      cwd,
      args: ["-c", "user.name=Ana Costa", "-c", "user.email=ana@example.com", ...args],
    })).stdout;
  }).pipe(Effect.provide(gitLayer));

const errorMessage = <A, E extends { readonly message: string }>(exit: Exit.Exit<A, E>) =>
  Exit.isFailure(exit)
    ? Option.match(Exit.findErrorOption(exit), { onNone: () => "", onSome: (e) => e.message })
    : "";

it.layer(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer))("MajordomeTopics", (it) => {
  it.effect("is empty for a project that is not a vault", () =>
    Effect.gen(function* () {
      const { service } = yield* setUp();
      const result = yield* service.list({ projectId: codeProject });
      assert.isFalse(result.isVault);
      assert.deepEqual(result.topics, []);
    }),
  );

  it.effect("suggests first topics from the vault's folders until they are skipped", () =>
    Effect.gen(function* () {
      const { service } = yield* setUp();
      const first = yield* service.list({ projectId: vaultProject });
      assert.isTrue(first.isVault);
      assert.equal(first.projectsFolder, "projects");
      assert.includeMembers([...first.folders], ["personal/fitness", "projects/flat-move"]);
      for (const folder of ["daily", "inbox", "attachments"]) {
        assert.notInclude(first.folders, folder);
      }
      // Order follows when the notes changed, which the test can't pin down.
      assert.sameDeepMembers(
        [...first.suggestions],
        [
          { title: "Flat move", folder: "projects/flat-move" },
          { title: "Fitness", folder: "personal/fitness" },
        ],
      );

      yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      const accepted = yield* service.list({ projectId: vaultProject });
      assert.deepEqual(
        accepted.suggestions.map((suggestion) => suggestion.folder),
        ["projects/flat-move"],
      );

      yield* service.dismissSuggestions({ projectId: vaultProject });
      const skipped = yield* service.list({ projectId: vaultProject });
      assert.deepEqual(skipped.suggestions, []);
      assert.equal(skipped.skippedSuggestions, 1);

      yield* service.dismissSuggestions({ projectId: vaultProject, restore: true });
      assert.deepEqual(yield* service.list({ projectId: vaultProject }), accepted);
    }),
  );

  it.effect("stores topics in the vault and creates a new folder with a short README", () =>
    Effect.gen(function* () {
      const { service, vault, fs } = yield* setUp();
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Quitting sugar",
        folder: "projects/quitting-sugar",
        createFolder: true,
      });
      assert.deepEqual(topic, {
        id: "quitting-sugar",
        title: "Quitting sugar",
        folder: "projects/quitting-sugar",
        threadId: null,
        folderExists: true,
        keyNote: "projects/quitting-sugar/README.md",
        lastMessagePreview: null,
        sideThreadIds: [],
        notesCount: 1,
        standing: null,
      });
      assert.include(
        yield* fs.readFileString(`${vault}/projects/quitting-sugar/README.md`),
        "# Quitting sugar",
      );
      assert.deepEqual(JSON.parse(yield* fs.readFileString(`${vault}/.majordome/topics.json`)), {
        topics: [
          {
            id: "quitting-sugar",
            title: "Quitting sugar",
            folder: "projects/quitting-sugar",
          },
        ],
      });
    }),
  );

  it.effect("offers ready-made topics and adds one with its notes, keeping the owner's", () =>
    Effect.gen(function* () {
      const { service, vault, fs } = yield* setUp();
      yield* fs.makeDirectory(`${vault}/household/Recipes`, { recursive: true });
      yield* fs.writeFileString(`${vault}/household/Recipes/dishes-we-like.md`, "Dal\n");
      const offered = (yield* service.list({ projectId: vaultProject })).readyTopics ?? [];
      const pick = (id: string) => offered.find((ready) => ready.id === id);
      // A folder the owner already has under one of its names is the one it uses.
      assert.deepInclude(pick("meals"), { folder: "household/Recipes", existing: true });
      assert.deepInclude(pick("money"), {
        folder: "projects/money",
        existing: false,
        routine: { key: "money", title: "Bills due soon", when: "Mondays at 8:30" },
      });
      assert.isUndefined(pick("trips")?.routine);

      const meals = yield* service.create({
        projectId: vaultProject,
        title: "Meals",
        folder: "household/Recipes",
        createFolder: false,
        readyMade: "meals",
      });
      assert.equal(meals.icon, "utensils");
      assert.equal(
        yield* fs.readFileString(`${vault}/household/Recipes/dishes-we-like.md`),
        "Dal\n",
      );
      yield* service.create({
        projectId: vaultProject,
        title: "Bills",
        folder: "projects/money",
        createFolder: true,
        readyMade: "money",
      });
      assert.include(
        yield* fs.readFileString(`${vault}/projects/money/bills-and-subscriptions.md`),
        "# Bills and subscriptions",
      );
      const left = (yield* service.list({ projectId: vaultProject })).readyTopics ?? [];
      assert.notIncludeMembers(
        left.map((ready) => ready.id),
        ["meals", "money"],
      );
    }),
  );

  it.effect("refuses folders outside the vault, missing ones and ones another topic uses", () =>
    Effect.gen(function* () {
      const { service } = yield* setUp();
      const create = (folder: string, createFolder = false) =>
        service
          .create({ projectId: vaultProject, title: "Topic", folder, createFolder })
          .pipe(Effect.exit);
      assert.equal(
        errorMessage(yield* create("../elsewhere", true)),
        "Choose a folder inside your notes.",
      );
      assert.equal(
        errorMessage(yield* create("personal/nowhere")),
        "There is no folder personal/nowhere in your notes.",
      );
      yield* create("personal/fitness");
      assert.equal(
        errorMessage(yield* create("personal/fitness")),
        "Another topic already uses personal/fitness.",
      );
      assert.equal(
        errorMessage(yield* create("daily")),
        "daily is for your daily notes, inbox or files, so it can't be a topic's folder.",
      );
    }),
  );

  it.effect(
    "says a topic made on another computer is missing here, so the app opens it there",
    () =>
      Effect.gen(function* () {
        const { service } = yield* setUp();
        const exit = yield* service
          .open({ projectId: vaultProject, topicId: "made-elsewhere" })
          .pipe(Effect.exit);
        assert.isTrue(Exit.isFailure(exit));
        const failure = Exit.isFailure(exit) ? Cause.squash(exit.cause) : undefined;
        assert.instanceOf(failure, MajordomeTopicsError);
        assert.equal((failure as MajordomeTopicsError).reason, "topic-missing");
      }),
  );

  it.effect("starts a topic's thread the first time it opens and keeps it out of settling", () =>
    Effect.gen(function* () {
      const { service, fake } = yield* setUp();
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      const { threadId } = yield* service.open({ projectId: vaultProject, topicId: topic.id });
      const thread = fake.threads.get(threadId)!;
      assert.equal(thread.title, "Fitness");
      assert.equal(thread.projectId, vaultProject);
      assert.isNotNull(thread.autoSettleDisabledAt);
      const created = fake.commands.find((command) => command.type === "thread.create");
      assert.deepInclude(created, { branch: null, worktreePath: null, modelSelection: model });

      const again = yield* service.open({ projectId: vaultProject, topicId: topic.id });
      assert.equal(again.threadId, threadId);
      assert.lengthOf(
        fake.commands.filter((command) => command.type === "thread.create"),
        1,
      );
      const listed = yield* service.list({ projectId: vaultProject });
      assert.equal(listed.topics[0]?.threadId, threadId);
      assert.isNull(listed.topics[0]?.lastMessagePreview);

      // The agent's reply, its body read from the message, then the owner writing after it.
      const reply = {
        type: "assistant_message",
        messageId: "reply",
        text: "",
        textOmitted: true,
        streaming: false,
      };
      fake.bodies.set("reply", "## Plan\n\n**Run** 5k on Tuesday.");
      fake.timelines.set(threadId, [reply]);
      assert.deepEqual(
        (yield* service.list({ projectId: vaultProject })).topics[0]?.lastMessagePreview,
        {
          author: "agent",
          text: "Plan",
        },
      );
      fake.timelines.set(threadId, [
        reply,
        { type: "user_message", createdBy: "user", messageId: "ask", text: "And Thursday?" },
        { type: "user_message", createdBy: "system", messageId: "wake", text: "Wake up" },
      ]);
      assert.deepEqual(
        (yield* service.list({ projectId: vaultProject })).topics[0]?.lastMessagePreview,
        {
          author: "you",
          text: "And Thursday?",
        },
      );

      // A deleted conversation starts over; the topic's memory is its folder.
      fake.threads.delete(threadId);
      const fresh = yield* service.open({ projectId: vaultProject, topicId: topic.id });
      assert.notEqual(fresh.threadId, threadId);
    }),
  );

  it.effect("lists other chats under a topic, new ones and ones moved in, until moved out", () =>
    Effect.gen(function* () {
      const { service, fake } = yield* setUp();
      const create = (title: string, folder: string) =>
        service.create({ projectId: vaultProject, title, folder, createFolder: true });
      const money = yield* create("Money", "projects/money");
      const fitness = yield* create("Fitness", "projects/fitness");
      const main = yield* service.open({ projectId: vaultProject, topicId: fitness.id });

      const side = yield* service.open({
        projectId: vaultProject,
        topicId: fitness.id,
        sideChat: true,
      });
      assert.notEqual(side.threadId, main.threadId);
      // Unlike the topic's own conversation, it is named by its first message and settles.
      assert.equal(fake.threads.get(side.threadId)?.title, "New thread");
      assert.isNull(fake.threads.get(side.threadId)?.autoSettleDisabledAt);
      const topics = () =>
        service
          .list({ projectId: vaultProject })
          .pipe(Effect.map((listed) => listed.topics.map((topic) => topic.sideThreadIds)));
      assert.deepEqual(yield* topics(), [[side.threadId], []]);

      const move = (threadId: ThreadId, topicId: string | null) =>
        service.setThreadTopic({ projectId: vaultProject, threadId, topicId });
      yield* move(side.threadId, money.id);
      assert.deepEqual(yield* topics(), [[], [side.threadId]]);
      yield* move(side.threadId, null);
      assert.deepEqual(yield* topics(), [[], []]);

      assert.equal(
        errorMessage(yield* Effect.exit(move(main.threadId, money.id))),
        "That chat already has its own place.",
      );
    }),
  );

  it("refuses a moved conversation that is too large or has a time that is not one", () => {
    const accepts = Schema.is(MajordomeAdoptTopicConversationInput);
    const input = (messages: ReadonlyArray<unknown>) => ({
      projectId: vaultProject,
      topicId: "fitness",
      sourceKey: "env-mac:thread-1",
      messages,
    });
    const message = { role: "user", text: "Hi", createdAt: "2026-11-01T09:00:00.000Z" };
    assert.isTrue(accepts(input([message])));
    assert.isFalse(accepts(input([{ ...message, createdAt: "yesterday-ish" }])));
    assert.isFalse(
      accepts(input([{ ...message, text: "x".repeat(MAJORDOME_MOVED_MESSAGE_TEXT_MAX + 1) }])),
    );
    assert.isFalse(
      accepts(input(Array.from({ length: MAJORDOME_MOVED_MESSAGES_MAX + 1 }, () => message))),
    );
  });

  it.effect("takes in a conversation from another computer as the topic's own", () =>
    Effect.gen(function* () {
      const { service, fake } = yield* setUp();
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "projects/fitness",
        createFolder: true,
      });
      const ref = { projectId: vaultProject, topicId: topic.id };
      const moved = [
        { role: "user" as const, text: "Plan my week", createdAt: "2026-11-01T09:00:00.000Z" },
        { role: "assistant" as const, text: "Three runs.", createdAt: "2026-11-01T09:00:05.000Z" },
      ];
      const adopt = service.adoptConversation({
        ...ref,
        sourceKey: "env-mac:thread-1",
        messages: moved,
      });
      const words = (threadId: ThreadId) => fake.messages.get(threadId)?.map((m) => m.text);

      // The conversation the phone started here stays, under the topic.
      const started = yield* service.open(ref);
      fake.messages.set(started.threadId, [{ role: "user", text: "Hi", streaming: false }]);
      const first = yield* adopt;
      assert.deepEqual(words(first.threadId), ["Plan my week", "Three runs."]);
      assert.equal(fake.threads.get(first.threadId)?.historyOrigin, "v1_import");
      assert.isNotNull(fake.threads.get(first.threadId)?.autoSettleDisabledAt);
      const listed = (yield* service.list({ projectId: vaultProject })).topics[0];
      assert.equal(listed?.threadId, first.threadId);
      assert.deepEqual(listed?.sideThreadIds, [started.threadId]);
      assert.isNull(fake.threads.get(started.threadId)?.autoSettleDisabledAt);

      // Moving the same conversation again changes nothing.
      assert.equal((yield* adopt).threadId, first.threadId);
      assert.deepEqual(words(first.threadId), ["Plan my week", "Three runs."]);
      // And it reads back as it came, ready to move on to a third computer.
      assert.deepEqual((yield* service.readConversation(ref)).messages, moved);

      // A conversation already taken in by other notes is not written into from here.
      fake.threads.get(first.threadId)!.projectId = ProjectId.make("other-vault");
      assert.equal(
        errorMessage(yield* Effect.exit(adopt)),
        "That conversation already belongs to other notes.",
      );
    }),
  );

  it.effect("brings another notes folder's topics over, with notes and conversations", () =>
    Effect.gen(function* () {
      const { service, fake, vault, fs, roots } = yield* setUp();
      const other = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-topics-other-" });
      const otherProject = ProjectId.make("other-vault");
      roots[otherProject] = other;
      yield* fs.makeDirectory(`${other}/.majordome`, { recursive: true });
      yield* fs.writeFileString(`${other}/.majordome/config.json`, "{}");
      // Here: a Fitness topic already. There: Fitness too, Trips, and Lisbon inside Trips.
      yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      const there = (title: string, folder: string) =>
        service.create({ projectId: otherProject, title, folder, createFolder: true });
      const fitness = yield* there("Fitness", "personal/fitness");
      yield* there("Trips", "projects/trips");
      yield* there("Lisbon", "projects/trips/lisbon");
      yield* fs.writeFileString(`${other}/personal/fitness/plan.md`, "Swim on Fridays\n");
      yield* fs.writeFileString(`${other}/projects/trips/lisbon/tram.md`, "Tram 28\n");
      const talk = yield* service.open({ projectId: otherProject, topicId: fitness.id });
      fake.messages.set(talk.threadId, [
        {
          role: "user",
          text: "Plan a swim",
          streaming: false,
          createdAt: DateTime.makeUnsafe("2026-11-01T09:00:00.000Z"),
        } as never,
      ]);

      const { topics } = yield* service.bringFrom({
        projectId: vaultProject,
        fromProjectId: otherProject,
      });
      // A title or folder already taken here gets a new name; nothing here is written over.
      assert.deepEqual(topics.map((topic) => [topic.title, topic.folder]).toSorted(), [
        ["Fitness (Notes)", "personal/fitness-2"],
        ["Lisbon", "projects/trips/lisbon"],
        ["Trips", "projects/trips"],
      ]);
      assert.equal(yield* fs.readFileString(`${vault}/personal/fitness/log.md`), "- Ran 5k\n");
      assert.equal(
        yield* fs.readFileString(`${vault}/personal/fitness-2/plan.md`),
        "Swim on Fridays\n",
      );
      assert.equal(yield* fs.readFileString(`${vault}/projects/trips/lisbon/tram.md`), "Tram 28\n");
      // The folder they came from keeps everything.
      assert.isTrue(yield* fs.exists(`${other}/personal/fitness/plan.md`));

      const listed = (yield* service.list({ projectId: vaultProject })).topics;
      assert.deepEqual(listed.map((topic) => topic.title).toSorted(), [
        "Fitness",
        "Fitness (Notes)",
        "Lisbon",
        "Trips",
      ]);
      const brought = listed.find((topic) => topic.title === "Fitness (Notes)");
      assert.deepEqual(
        fake.messages.get(brought!.threadId!)?.map((message) => message.text),
        ["Plan a swim"],
      );
      assert.equal(fake.threads.get(brought!.threadId!)?.projectId, vaultProject);

      assert.equal(
        errorMessage(
          yield* Effect.exit(
            service.bringFrom({ projectId: vaultProject, fromProjectId: vaultProject }),
          ),
        ),
        "Choose two different notes folders.",
      );
    }),
  );

  it.effect(
    "keeps one conversation behind the Routines screen until a fresh one is asked for",
    () =>
      Effect.gen(function* () {
        const { service, fake } = yield* setUp();
        assert.isNull((yield* service.list({ projectId: vaultProject })).routinesThreadId);

        const { threadId } = yield* service.openRoutinesConversation({ projectId: vaultProject });
        const thread = fake.threads.get(threadId)!;
        assert.equal(thread.projectId, vaultProject);
        assert.isNotNull(thread.autoSettleDisabledAt);
        assert.equal(
          (yield* service.openRoutinesConversation({ projectId: vaultProject })).threadId,
          threadId,
        );
        assert.equal((yield* service.list({ projectId: vaultProject })).routinesThreadId, threadId);

        // The old conversation leaves the chats for the archive.
        const fresh = yield* service.openRoutinesConversation({
          projectId: vaultProject,
          fresh: true,
        });
        assert.notEqual(fresh.threadId, threadId);
        assert.isNotNull(thread.archivedAt);
        assert.equal(
          (yield* service.list({ projectId: vaultProject })).routinesThreadId,
          fresh.threadId,
        );

        const exit = yield* service
          .openRoutinesConversation({ projectId: codeProject })
          .pipe(Effect.exit);
        assert.equal(errorMessage(exit), "That notes folder was not found.");
      }),
  );

  it.effect("keeps one Set-up conversation, and starts another once it is archived", () =>
    Effect.gen(function* () {
      const { service, fake } = yield* setUp();
      assert.isNull((yield* service.list({ projectId: vaultProject })).setupThreadId);

      const { threadId } = yield* service.openSetupConversation({ projectId: vaultProject });
      const thread = fake.threads.get(threadId)!;
      assert.equal(thread.projectId, vaultProject);
      assert.equal(thread.title, "Set-up");
      // It settles like any chat, so it never piles up among the open ones.
      assert.isNull(thread.autoSettleDisabledAt);
      assert.equal(
        (yield* service.openSetupConversation({ projectId: vaultProject })).threadId,
        threadId,
      );
      assert.equal((yield* service.list({ projectId: vaultProject })).setupThreadId, threadId);

      // It has its own place, so it cannot be filed under a topic.
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Money",
        folder: "projects/money",
        createFolder: true,
      });
      const filed = yield* service
        .setThreadTopic({ projectId: vaultProject, threadId, topicId: topic.id })
        .pipe(Effect.exit);
      assert.equal(errorMessage(filed), "That chat already has its own place.");

      thread.archivedAt = "2026-11-28T10:00:00.000Z";
      assert.isNull((yield* service.list({ projectId: vaultProject })).setupThreadId);
      const next = yield* service.openSetupConversation({ projectId: vaultProject });
      assert.notEqual(next.threadId, threadId);

      const exit = yield* service
        .openSetupConversation({ projectId: codeProject })
        .pipe(Effect.exit);
      assert.equal(errorMessage(exit), "That notes folder was not found.");
    }),
  );

  it.effect("says what to do when it has no model to start the thread with", () =>
    Effect.gen(function* () {
      const { service } = yield* setUp({ defaultModel: null });
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      const exit = yield* service
        .open({ projectId: vaultProject, topicId: topic.id })
        .pipe(Effect.exit);
      assert.include(errorMessage(exit), "No AI provider is ready yet");
    }),
  );

  it.effect("makes a recent chat a topic, and hands it back when the topic is removed", () =>
    Effect.gen(function* () {
      const { service, fake, vault, fs } = yield* setUp();
      const chatId = ThreadId.make("chat-1");
      fake.threads.set(chatId, {
        id: chatId,
        projectId: vaultProject,
        title: "Running plans",
        archivedAt: null,
        settledOverride: "settled",
        autoSettleDisabledAt: null,
        modelSelection: model,
      });
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
        threadId: chatId,
      });
      assert.equal(topic.threadId, chatId);
      const adopted = fake.threads.get(chatId)!;
      assert.equal(adopted.title, "Fitness");
      assert.isNull(adopted.settledOverride);
      assert.isNotNull(adopted.autoSettleDisabledAt);
      assert.equal(
        (yield* service.open({ projectId: vaultProject, topicId: topic.id })).threadId,
        chatId,
      );

      const twice = yield* service
        .create({
          projectId: vaultProject,
          title: "Again",
          folder: "projects/flat-move",
          createFolder: false,
          threadId: chatId,
        })
        .pipe(Effect.exit);
      assert.equal(errorMessage(twice), "That chat is already a topic.");

      yield* service.remove({ projectId: vaultProject, topicId: topic.id });
      assert.deepEqual((yield* service.list({ projectId: vaultProject })).topics, []);
      assert.isNull(fake.threads.get(chatId)!.autoSettleDisabledAt);
      assert.equal(yield* fs.readFileString(`${vault}/personal/fitness/log.md`), "- Ran 5k\n");
    }),
  );

  it.effect("deletes a topic's notes as one saved step, and an undo brings all of it back", () =>
    Effect.gen(function* () {
      const { service, fake, vault, fs } = yield* setUp();
      const git = gitIn(vault);
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      yield* fs.writeFileString(`${vault}/personal/fitness/plan.pdf`, "pdf");
      yield* git(["init", "--quiet", "-b", "main"]);
      yield* git(["add", "--all"]);
      yield* git(["commit", "--quiet", "--message", "Notes"]);
      const { threadId } = yield* service.open({ projectId: vaultProject, topicId: topic.id });

      const { undoCommit } = yield* service.removeWithNotes({
        projectId: vaultProject,
        topicId: topic.id,
      });
      assert.isFalse(yield* fs.exists(`${vault}/personal/fitness`));
      assert.deepEqual((yield* service.list({ projectId: vaultProject })).topics, []);
      assert.isNull(fake.threads.get(threadId)!.autoSettleDisabledAt);
      // Other notes are untouched, and nothing is left unsaved for the next save to pick up.
      assert.equal(yield* fs.readFileString(`${vault}/projects/flat-move/visas.md`), "# Visas\n");
      assert.equal((yield* git(["status", "--porcelain"])).trim(), "");
      assert.include(
        yield* git(["log", "-1", "--format=%an: %s"]),
        "Majordome: Removed the topic “Fitness” and its notes",
      );

      assert.isNotNull(undoCommit);
      const undone = yield* undoVaultCommit({ cwd: vault, commit: undoCommit! }).pipe(
        Effect.provide(gitLayer),
      );
      assert.equal(undone.status, "undone");
      assert.equal(yield* fs.readFileString(`${vault}/personal/fitness/log.md`), "- Ran 5k\n");
      assert.equal(yield* fs.readFileString(`${vault}/personal/fitness/plan.pdf`), "pdf");
      const [back] = (yield* service.list({ projectId: vaultProject })).topics;
      assert.equal(back?.title, "Fitness");
      // The topic gets its own conversation back, not a new empty one.
      assert.equal(
        (yield* service.open({ projectId: vaultProject, topicId: topic.id })).threadId,
        threadId,
      );
      assert.isNotNull(fake.threads.get(threadId)!.autoSettleDisabledAt);
    }),
  );

  it.effect("deletes notes that were never saved, with nothing to undo", () =>
    Effect.gen(function* () {
      const { service, vault, fs } = yield* setUp();
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      assert.deepEqual(
        yield* service.removeWithNotes({ projectId: vaultProject, topicId: topic.id }),
        { undoCommit: null },
      );
      assert.isFalse(yield* fs.exists(`${vault}/personal/fitness`));
      assert.isTrue(yield* fs.exists(`${vault}/personal`));
    }),
  );

  it.effect(
    "refuses to delete a folder another topic keeps its notes in, or one no topic may have",
    () =>
      Effect.gen(function* () {
        const { service, vault, fs } = yield* setUp();
        const add = (title: string, folder: string) =>
          service.create({ projectId: vaultProject, title, folder, createFolder: true });
        const personal = yield* add("Personal", "personal");
        yield* add("Fitness", "personal/fitness");
        const nested = yield* service
          .removeWithNotes({ projectId: vaultProject, topicId: personal.id })
          .pipe(Effect.exit);
        assert.equal(
          errorMessage(nested),
          "Fitness keeps its notes inside personal. Remove or move it first.",
        );
        assert.isTrue(yield* fs.exists(`${vault}/personal/fitness/log.md`));

        // A list edited by hand cannot point the deletion outside a topic's folder.
        yield* fs.writeFileString(
          `${vault}/.majordome/topics.json`,
          JSON.stringify({ topics: [{ id: "all", title: "All", folder: "daily" }] }),
        );
        const [edited] = (yield* service.list({ projectId: vaultProject })).topics;
        const outside = yield* service
          .removeWithNotes({ projectId: vaultProject, topicId: edited!.id })
          .pipe(Effect.exit);
        assert.equal(errorMessage(outside), "daily is not a folder Majordome can delete.");
        assert.isTrue(yield* fs.exists(`${vault}/daily/2026-11-15.md`));
      }),
  );

  it.effect("says what deleting a topic's notes would lose, from a model that read them", () =>
    Effect.gen(function* () {
      const { service, vault, fs, prompts } = yield* setUp({
        notesAnswer:
          "- **Your 5k times** since spring.\n2. You would lose the plan your coach wrote.\n\n",
      });
      const topic = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      yield* fs.writeFileString(`${vault}/personal/fitness/plan.pdf`, "pdf");
      assert.deepEqual(
        yield* service.summarizeNotes({ projectId: vaultProject, topicId: topic.id }),
        { summary: "Your 5k times since spring.\nThe plan your coach wrote.", otherFiles: 1 },
      );
      assert.include(prompts.at(-1), '<note path="log.md">\n- Ran 5k\n</note>');

      // No model, or a folder with no notes: no summary, and still no failure.
      const silent = yield* setUp();
      const quiet = yield* silent.service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      assert.deepEqual(
        yield* silent.service.summarizeNotes({ projectId: vaultProject, topicId: quiet.id }),
        { summary: null, otherFiles: 0 },
      );
    }),
  );

  it.effect("puts a new topic first", () =>
    Effect.gen(function* () {
      const { service } = yield* setUp();
      const add = (title: string, folder: string) =>
        service.create({ projectId: vaultProject, title, folder, createFolder: true });
      yield* add("Fitness", "personal/fitness");
      yield* add("Flat move", "projects/flat-move");
      assert.deepEqual(
        (yield* service.list({ projectId: vaultProject })).topics.map((topic) => topic.title),
        ["Flat move", "Fitness"],
      );
    }),
  );

  it.effect("only adopts chats from the same vault", () =>
    Effect.gen(function* () {
      const { service, fake } = yield* setUp();
      const chatId = ThreadId.make("code-chat");
      fake.threads.set(chatId, {
        id: chatId,
        projectId: codeProject,
        title: "Refactor",
        archivedAt: null,
        settledOverride: null,
        autoSettleDisabledAt: null,
        modelSelection: model,
      });
      const exit = yield* service
        .create({
          projectId: vaultProject,
          title: "Fitness",
          folder: "personal/fitness",
          createFolder: false,
          threadId: chatId,
        })
        .pipe(Effect.exit);
      assert.equal(errorMessage(exit), "That chat is not in these notes.");
    }),
  );

  it.effect("renames, moves and reorders topics", () =>
    Effect.gen(function* () {
      const { service, fake, vault, fs } = yield* setUp();
      const create = (title: string, folder: string) =>
        service.create({ projectId: vaultProject, title, folder, createFolder: false });
      const fitness = yield* create("Fitness", "personal/fitness");
      const flat = yield* create("Flat", "projects/flat-move");
      const { threadId } = yield* service.open({ projectId: vaultProject, topicId: fitness.id });

      const renamed = yield* service.update({
        projectId: vaultProject,
        topicId: fitness.id,
        title: "Running",
        folder: "personal/running",
        createFolder: true,
      });
      assert.deepInclude(renamed, { title: "Running", folder: "personal/running", threadId });
      assert.equal(fake.threads.get(threadId)!.title, "Running");
      assert.isTrue(yield* fs.exists(`${vault}/personal/running/README.md`));

      const withIcon = yield* service.update({
        projectId: vaultProject,
        topicId: fitness.id,
        icon: "footprints",
      });
      assert.deepInclude(withIcon, { title: "Running", icon: "footprints" });
      assert.include(yield* fs.readFileString(`${vault}/.majordome/topics.json`), '"footprints"');
      const automatic = yield* service.update({
        projectId: vaultProject,
        topicId: fitness.id,
        icon: null,
      });
      assert.notProperty(automatic, "icon");

      yield* service.reorder({ projectId: vaultProject, topicIds: [flat.id, fitness.id] });
      assert.deepEqual(
        (yield* service.list({ projectId: vaultProject })).topics.map((topic) => topic.title),
        ["Flat", "Running"],
      );
    }),
  );

  it.effect("finishes a topic and brings it back, keeping its notes, chat and place", () =>
    Effect.gen(function* () {
      const { service, vault, fs } = yield* setUp();
      const create = (title: string, folder: string) =>
        service.create({ projectId: vaultProject, title, folder, createFolder: false });
      const fitness = yield* create("Fitness", "personal/fitness");
      const flat = yield* create("Flat", "projects/flat-move");
      const { threadId } = yield* service.open({ projectId: vaultProject, topicId: fitness.id });
      const update = (change: { finished?: boolean; title?: string }) =>
        service.update({ projectId: vaultProject, topicId: fitness.id, ...change });
      const listed = service
        .list({ projectId: vaultProject })
        .pipe(Effect.map((result) => result.topics));

      const finished = yield* update({ finished: true });
      assert.deepInclude(finished, { threadId, folderExists: true });
      assert.isString(finished.finishedAt);
      assert.include(yield* fs.readFileString(`${vault}/.majordome/topics.json`), '"finishedAt"');
      assert.isTrue(yield* fs.exists(`${vault}/personal/fitness/log.md`));

      // Another change, and a new order that leaves it out, keep it finished.
      assert.equal((yield* update({ title: "Running" })).finishedAt, finished.finishedAt);
      assert.equal((yield* update({ finished: true })).finishedAt, finished.finishedAt);
      yield* service.reorder({ projectId: vaultProject, topicIds: [flat.id] });
      assert.deepEqual(
        (yield* listed).map((topic) => [topic.title, topic.finishedAt]),
        [
          ["Flat", undefined],
          ["Running", finished.finishedAt],
        ],
      );
      assert.deepEqual(yield* service.open({ projectId: vaultProject, topicId: fitness.id }), {
        threadId,
      });

      assert.notProperty(yield* update({ finished: false }), "finishedAt");
      assert.notInclude(yield* fs.readFileString(`${vault}/.majordome/topics.json`), "finishedAt");
    }),
  );

  it.effect("says where a topic stands and how many notes it has, from its folder", () =>
    Effect.gen(function* () {
      const { service, vault, fs } = yield* setUp();
      const create = (title: string, folder: string) =>
        service.create({ projectId: vaultProject, title, folder, createFolder: false });
      yield* create("Fitness", "personal/fitness");
      yield* fs.writeFileString(
        `${vault}/personal/fitness/log.md`,
        "## Where things stand\n- Week 3 of 12.\n- Next: long run on 28 Nov.\n\n## Log\n- Ran 5k\n",
      );
      yield* fs.makeDirectory(`${vault}/personal/fitness/plans`);
      yield* fs.writeFileString(`${vault}/personal/fitness/plans/week-3.md`, "Mon: rest\n");
      const [listed] = (yield* service.list({ projectId: vaultProject })).topics;
      assert.equal(listed!.notesCount, 2);
      assert.equal(listed!.standing?.text, "Week 3 of 12.\nNext: long run on 28 Nov.");
      assert.match(listed!.standing?.updatedAt ?? "", /^\d{4}-\d\d-\d\dT/);
    }),
  );

  it.effect("suggests a folder for a new topic from the vault's folders", () =>
    Effect.gen(function* () {
      const { service, fake, prompts } = yield* setUp({
        folderAnswer: "personal/finances/electricity",
      });
      const chat = ThreadId.make("chat-bill");
      fake.threads.set(chat, {
        id: chat,
        projectId: vaultProject,
        title: "Paying the Power Bill",
        archivedAt: null,
        settledOverride: null,
        autoSettleDisabledAt: null,
        modelSelection: model,
      });
      fake.timelines.set(chat, [
        { type: "user_message", createdBy: "user", messageId: "ask", text: "How do I pay EDF?" },
      ]);
      yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });

      assert.deepEqual(
        yield* service.suggestFolder({
          projectId: vaultProject,
          title: "Paying the Power Bill",
          threadId: chat,
        }),
        { folder: "personal/finances/electricity", existing: false },
      );
      assert.include(prompts[0], "Paying the Power Bill");
      assert.include(prompts[0], "How do I pay EDF?");
      assert.include(prompts[0], "- personal/fitness (taken)");
      assert.include(prompts[0], "- projects/flat-move\n");
      assert.notInclude(prompts[0], "- daily");
    }),
  );

  it.effect("suggests a folder that is already there as an existing one", () =>
    Effect.gen(function* () {
      const { service } = yield* setUp({ folderAnswer: "Projects/Flat-Move\n" });
      assert.deepEqual(
        yield* service.suggestFolder({ projectId: vaultProject, title: "Moving to Flat" }),
        { folder: "projects/flat-move", existing: true },
      );
    }),
  );

  it.effect("falls back to the projects folder when the answer cannot be used", () =>
    Effect.gen(function* () {
      const fallback = { folder: "projects/moving-to-flat", existing: false };
      const input = { projectId: vaultProject, title: "Moving to Flat" };
      const outside = yield* setUp({ folderAnswer: "../elsewhere/flat" });
      assert.deepEqual(yield* outside.service.suggestFolder(input), fallback);
      const noProvider = yield* setUp();
      assert.deepEqual(yield* noProvider.service.suggestFolder(input), fallback);
      assert.lengthOf(noProvider.prompts, 1);
      assert.deepEqual(
        yield* noProvider.service.suggestFolder({ ...input, projectId: codeProject }),
        fallback,
      );
    }),
  );

  it.effect("asks a model for the icon of a topic whose name the keywords miss", () =>
    Effect.gen(function* () {
      const { service, vault, fs, prompts } = yield* setUp({ iconAnswer: "Shirt\n" });
      const styled = yield* service.create({
        projectId: vaultProject,
        title: "Fasion",
        folder: "projects/fasion",
        createFolder: true,
      });
      assert.equal(styled.icon, "shirt");
      assert.include(prompts[0], "Fasion");
      assert.include(prompts[0], "projects/fasion");
      assert.include(
        yield* fs.readFileString(`${vault}/.majordome/topics.json`),
        '"icon": "shirt"',
      );

      // The keywords already name one: no model.
      const fitness = yield* service.create({
        projectId: vaultProject,
        title: "Fitness",
        folder: "personal/fitness",
        createFolder: false,
      });
      assert.isUndefined(fitness.icon);
      assert.lengthOf(prompts, 1);
    }),
  );

  it.effect("leaves the icon to the keywords when the model answers none or nothing usable", () =>
    Effect.gen(function* () {
      const input = { projectId: vaultProject, folder: "projects/atlas", createFolder: true };
      const none = yield* setUp({ iconAnswer: "hash" });
      assert.isUndefined((yield* none.service.create({ ...input, title: "Atlas" })).icon);
      const unknown = yield* setUp({ iconAnswer: "rocket" });
      assert.isUndefined((yield* unknown.service.create({ ...input, title: "Atlas" })).icon);
      const noProvider = yield* setUp();
      assert.isUndefined((yield* noProvider.service.create({ ...input, title: "Atlas" })).icon);
    }),
  );
});
