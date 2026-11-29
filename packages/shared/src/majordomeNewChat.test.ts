import { ProviderDriverKind, ProviderInstanceId, type ServerProvider } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";

import { modelLevelsOnAccount, type ModelLevelSettings } from "./majordomeModelLevels.ts";
import { chatSelectionAfterSignOut, newChatModelLevels } from "./majordomeNewChat.ts";

function provider(
  driver: string,
  slugs: ReadonlyArray<string>,
  overrides: Partial<ServerProvider> = {},
): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(driver),
    driver: ProviderDriverKind.make(driver),
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-11-29T11:00:00.000Z",
    models: slugs.map((slug, index) => ({
      slug,
      name: slug,
      isCustom: false,
      capabilities: null,
      ...(index === 0 ? { isDefault: true } : {}),
    })),
    slashCommands: [],
    skills: [],
    ...overrides,
  };
}

const claude = provider("claudeAgent", [
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
]);
const chatGpt = provider("codex", ["gpt-6-astra", "gpt-6.1-sol", "gpt-6-luna"]);
// What ChatGPT reports once signed out on the phone.
const chatGptSignedOut = provider("codex", [], {
  status: "warning",
  auth: { status: "unauthenticated" },
});
const mistral = provider("acpRegistry", ["mistral-medium-3.5", "mistral-large-4"], {
  instanceId: ProviderInstanceId.make("mistral"),
  registryAgentId: "mistral-vibe",
});
// Vibe keeps running after a sign-out; it forgets its models and its sign-in turns unknown.
const mistralSignedOut = {
  ...mistral,
  auth: { status: "unknown" as const },
  models: [{ slug: "default", name: "Default", isCustom: false, capabilities: null }],
};

const noChoice: ModelLevelSettings = {
  textGenerationModelSelection: { instanceId: claude.instanceId, model: "claude-haiku-5-5" },
  defaultModelSelection: null,
  powerfulModelSelection: null,
};
const onClaude = {
  quick: { instanceId: claude.instanceId, model: "claude-haiku-5-5" },
  everyday: { instanceId: claude.instanceId, model: "claude-sonnet-5-5" },
  powerful: { instanceId: claude.instanceId, model: "claude-opus-5-5" },
};

it("starts new chats on a signed-in AI once the chosen one is signed out", () => {
  const onChatGpt = { ...noChoice, ...modelLevelsOnAccount(chatGpt) };
  expect(
    newChatModelLevels({ providers: [claude, chatGptSignedOut], settings: onChatGpt }),
  ).toEqual(onClaude);
  const onMistral = { ...noChoice, ...modelLevelsOnAccount(mistral) };
  expect(
    newChatModelLevels({ providers: [claude, mistralSignedOut], settings: onMistral }),
  ).toEqual(onClaude);
});

it("goes back to the chosen AI when it is signed in again", () => {
  const onMistral = { ...noChoice, ...modelLevelsOnAccount(mistral) };
  expect(
    newChatModelLevels({ providers: [claude, mistral], settings: onMistral }).everyday,
  ).toEqual({ instanceId: mistral.instanceId, model: "mistral-medium-3.5" });
});

it("keeps the chosen AI while no other one is signed in", () => {
  const onChatGpt = { ...noChoice, ...modelLevelsOnAccount(chatGpt) };
  expect(
    newChatModelLevels({ providers: [chatGptSignedOut], settings: onChatGpt }).everyday,
  ).toEqual({ instanceId: chatGpt.instanceId, model: "gpt-6.1-sol" });
});

it("moves a chat on a signed-out AI to the same level on the AI new chats use", () => {
  // The owner's Powerful pick is the ChatGPT model the chat is on.
  const settings: ModelLevelSettings = {
    textGenerationModelSelection: { instanceId: claude.instanceId, model: "claude-haiku-5-5" },
    defaultModelSelection: { instanceId: claude.instanceId, model: "claude-sonnet-5-5" },
    powerfulModelSelection: { instanceId: chatGpt.instanceId, model: "gpt-6-astra" },
  };
  const onChatGpt = { instanceId: chatGpt.instanceId, model: "gpt-6-astra" };
  const moved = chatSelectionAfterSignOut({
    selection: onChatGpt,
    providers: [claude, chatGptSignedOut],
    settings,
  });
  expect(moved?.instanceId).toBe(claude.instanceId);
  expect(moved).toEqual(
    newChatModelLevels({ providers: [claude, chatGptSignedOut], settings }).powerful,
  );
  // Its own AI still answers: nothing moves.
  expect(
    chatSelectionAfterSignOut({ selection: onChatGpt, providers: [claude, chatGpt], settings }),
  ).toBeNull();
  // Signed out, but no other AI can answer.
  expect(
    chatSelectionAfterSignOut({ selection: onChatGpt, providers: [chatGptSignedOut], settings }),
  ).toBeNull();
  // Still being checked, as every AI is while a server starts: nothing moves.
  expect(
    chatSelectionAfterSignOut({
      selection: { instanceId: mistral.instanceId, model: "default" },
      providers: [claude, mistralSignedOut],
      settings,
    }),
  ).toBeNull();
});
