/** Majordome runs beside T3 Code on the same machine, so it keeps its own home and never opens T3 Code's. */

export const MAJORDOME_HOME_DIRNAME = ".majordome";

const T3_CODE_HOME_DIRNAME = ".t3";

const normalize = (value: string): string => value.replaceAll("\\", "/").replace(/\/+$/, "");

/**
 * True when `baseDir` is a home T3 Code keeps state in: `~/.t3` or its dev home `~/.t3/dev`.
 * Other folders under `~/.t3`, such as projects and worktrees, are fine. Both paths must be absolute.
 */
export function isT3CodeHome(baseDir: string, homeDirectory: string): boolean {
  const t3Home = `${normalize(homeDirectory)}/${T3_CODE_HOME_DIRNAME}`;
  const candidate = normalize(baseDir);
  return candidate === t3Home || candidate === `${t3Home}/dev`;
}

export function t3CodeHomeRefusal(baseDir: string): string {
  return `Majordome will not use ${baseDir}: T3 Code keeps its data there. Unset T3CODE_HOME or pass --home-dir with another folder, such as ~/${MAJORDOME_HOME_DIRNAME}.`;
}

/**
 * Majordome is for notes, not code: its chats are not listed the pull request, issue and
 * worktree tools, and are not told how to use them. Upstream's tests of those turn this off.
 */
export const hidesCodingTools: boolean = true;

/**
 * The AIs Majordome offers, named by the plan the owner pays for, in the order it offers them.
 * Mistral runs through its own agent, Vibe, from the ACP Registry: `agentId` tells it from the
 * registry's other agents. `instanceId` is the account each AI gets before the owner adds another.
 */
export const MISTRAL_AI = {
  driver: "acpRegistry",
  agentId: "mistral-vibe",
  instanceId: "mistral",
  name: "Mistral",
} as const;

export const MAJORDOME_AIS = [
  { driver: "claudeAgent", instanceId: "claudeAgent", name: "Claude" },
  { driver: "codex", instanceId: "codex", name: "ChatGPT" },
  { driver: "antigravity", instanceId: "antigravity", name: "Gemini" },
  MISTRAL_AI,
] as const;

export type MajordomeAi = (typeof MAJORDOME_AIS)[number];

/** The AI an account runs, as Majordome knows it; undefined for one it does not offer. */
export function majordomeAiOf(provider: {
  readonly driver: string;
  readonly registryAgentId?: string | undefined;
}): MajordomeAi | undefined {
  return MAJORDOME_AIS.find(
    (ai) =>
      ai.driver === provider.driver &&
      (!("agentId" in ai) || ai.agentId === provider.registryAgentId),
  );
}

/** Where Majordome's terms are, linked from each place an AI account is set up. */
export const MAJORDOME_TERMS_URL = "https://majord.me/terms#ai-accounts";

/** Said under every list of AIs: the account is the owner's, and so is the risk. */
export const AI_ACCOUNT_DISCLAIMER =
  "Each AI runs on your own account, under its maker's terms. If they limit or close it, Majordome is not responsible.";

/**
 * Said wherever Gemini can be chosen. Google has suspended Gemini on accounts used through apps
 * like this one, T3 Code's own driver included.
 */
export const GEMINI_RISK = {
  label: "Not recommended",
  short: "Not recommended. Google has closed accounts used this way.",
  title: "Google may close your account",
  body: "Google has cut off Gemini, with no warning, for people using it through apps like Majordome, and an account can be closed entirely. Use a Google account you could lose, not the one with your email and photos, or choose another AI. Majordome cannot prevent this and is not responsible for it.",
} as const;

/** Majordome's name for an account's AI, or `fallback` for one it has no name for. */
export function majordomeAiProviderName(
  provider: Parameters<typeof majordomeAiOf>[0],
  fallback: string,
): string {
  return majordomeAiOf(provider)?.name ?? fallback;
}

/** True for the account each AI starts with, which lists show under the AI's own name. */
export function isFirstMajordomeAccount(provider: {
  readonly driver: string;
  readonly registryAgentId?: string | undefined;
  readonly instanceId: string;
}): boolean {
  return majordomeAiOf(provider)?.instanceId === provider.instanceId;
}

/** What a server the owner runs calls itself, set in the image. */
export const OWN_SERVER_NAME = "Your server";
/** What a server Majordome hosts for the owner calls itself. */
export const HOSTED_SERVER_NAME = "Majordome server";

/**
 * The name of a server Majordome hosts, from the variable set when it is created. The app tells
 * a hosted server by this name, never by its address, so a change of host changes nothing.
 */
export function hostedServerName(
  environment: Readonly<Record<string, string | undefined>>,
): string | null {
  const flag = environment.MAJORDOME_HOSTED?.trim().toLowerCase();
  return flag === "1" || flag === "true" ? HOSTED_SERVER_NAME : null;
}

/**
 * What a Majordome server is drawn as: a cloud for one Majordome hosts, a server for one the
 * owner runs. What the machine looks like from inside says the opposite as often as not: a
 * rented server is a virtual machine, and a hosted one does not look like one.
 */
export function majordomeMachineKind<Detected>(input: {
  readonly hosted: boolean;
  /** The name the server gives itself. */
  readonly label: string;
  /** What the machine looks like from inside, when that could be told. */
  readonly detected: Detected;
}): Detected | "cloud" | "server" {
  if (input.hosted) return "cloud";
  return input.label === OWN_SERVER_NAME ? "server" : input.detected;
}

/** What the map button sends: the words a person would type to see what the assistant has. */
export const SHOW_SETUP_REQUEST =
  "Show me a diagram of what you know, what you can do and what you have access to here.";

/** The button shown while the notes have no note about the owner, and what it sends. */
export const START_ABOUT_YOU_LABEL = "Start it from my notes";
export const START_ABOUT_YOU_REQUEST =
  "Start my About you note: search my notes for my name, address, phone, email, where I work, the people in my household and my emergency contact. Write what you find, then tell me what you wrote and what is still missing.";

export const SHOW_SETUP_LABEL = "What your assistant can see and do";

/** The title the computer gives a chat until its first message names it. */
const STORED_UNTITLED_TITLE = "New thread";
const SHOWN_UNTITLED_TITLE = "New chat";

/** True for a title no one chose: the computer's, or the one a client shows and sends. */
export function isUntitledChatTitle(title: string): boolean {
  return title === STORED_UNTITLED_TITLE || title === SHOWN_UNTITLED_TITLE;
}

/** A chat's title as shown: one not named yet reads "New chat". */
export function chatTitle(title: string): string {
  return title === STORED_UNTITLED_TITLE ? SHOWN_UNTITLED_TITLE : title;
}
