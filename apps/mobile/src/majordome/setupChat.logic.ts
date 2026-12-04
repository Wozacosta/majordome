import type { EnvironmentId, MajordomeTopicsResult, ProjectId, ThreadId } from "@t3tools/contracts";
import { appToConnect } from "@t3tools/shared/majordomeApps";

/** A computer's Set-up chat: where it is, and its thread once it has been started. */
export interface SetupChatRef {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
  readonly threadId: ThreadId | null;
}

/**
 * The Set-up chat of each notes folder among the listed projects, from each project's topic list
 * (null while it loads or when its computer cannot be reached). A computer from before the
 * Set-up chat does not say `setupThreadId` at all, and is left out.
 */
export function findSetupChats(
  projects: ReadonlyArray<{ readonly environmentId: EnvironmentId; readonly id: ProjectId }>,
  results: ReadonlyArray<Pick<MajordomeTopicsResult, "isVault" | "setupThreadId"> | null>,
): ReadonlyArray<SetupChatRef> {
  return projects.flatMap((project, index) => {
    const result = results[index];
    if (result == null || !result.isVault || result.setupThreadId === undefined) return [];
    return [
      {
        environmentId: project.environmentId,
        projectId: project.id,
        threadId: result.setupThreadId,
      },
    ];
  });
}

/** Whether a chat is some computer's Set-up chat. */
export function isSetupChat(
  chats: ReadonlyArray<SetupChatRef>,
  environmentId: string,
  threadId: string,
): boolean {
  return chats.some((chat) => chat.environmentId === environmentId && chat.threadId === threadId);
}

/** What the Set-up chat's message box invites. */
export const SETUP_CHAT_PLACEHOLDER = "Ask about your set-up…";
export const SETUP_CHAT_BUTTON_LABEL = "Ask about your set-up";

/** The phone's own page for a screen the assistant links to. A computer's page names which one. */
export type PhoneScreen<Id extends string = string> =
  | {
      readonly page:
        | "SettingsProviderAccounts"
        | "SettingsAppearance"
        | "SettingsVoice"
        | "SettingsSavedKeys"
        | "SettingsArchive"
        | "SettingsAccount"
        | "SettingsEnvironments"
        | "SettingsPhoneNotifications"
        | "SettingsScheduledTasks"
        | "SettingsAbout"
        | "ReadingList";
    }
  | { readonly page: "SettingsEnvironmentDetail"; readonly environmentId: Id };

const PHONE_PAGES: Readonly<
  Record<string, Exclude<PhoneScreen["page"], "SettingsEnvironmentDetail">>
> = {
  "/settings/providers": "SettingsProviderAccounts",
  "/settings/appearance": "SettingsAppearance",
  "/settings/voice": "SettingsVoice",
  "/settings/secrets": "SettingsSavedKeys",
  "/settings/archived": "SettingsArchive",
  "/settings/account": "SettingsAccount",
  "/settings/connections": "SettingsEnvironments",
  // On the computer this page pairs a phone; on the phone it is the phone's own notifications.
  "/settings/phone": "SettingsPhoneNotifications",
  "/settings/about": "SettingsAbout",
  // The phone's Routines list also holds the reminders, as routines that run once.
  "/routines": "SettingsScheduledTasks",
  "/reminders": "SettingsScheduledTasks",
  "/settings/scheduled-tasks": "SettingsScheduledTasks",
  "/reading": "ReadingList",
};

/** What the computer keeps on two pages, the phone shows on the page of the computer itself. */
const COMPUTER_PAGE: ReadonlySet<string> = new Set(["/settings/threads", "/settings/maintenance"]);

/** The computer's name for each screen the phone has no page for. */
const COMPUTER_ONLY: Readonly<Record<string, string>> = {
  "/settings/connectors": "Connections",
  "/settings/backup": "Back up my brain",
  "/settings/always-on": "Your servers",
  "/settings/private-documents": "Private documents",
  "/settings/skills": "Skills",
  "/settings/overview": "Status",
  "/settings/account": "Your account",
  "/settings/general": "General",
  "/settings/chat": "Writing messages",
  "/settings/keybindings": "Keyboard shortcuts",
  "/settings/projects": "Notes folders",
  "/settings/access": "Sharing & access",
  "/todos": "To-dos",
  "/notes": "Notes",
  "/feed": "What it did",
  "/library": "Library",
  "/usage": "Usage",
};

/**
 * Where a screen the assistant links to, such as `/settings/providers`, is: one of the phone's
 * own pages, or only in the computer's app, with the name it has there (null for a screen this
 * app has never heard of). `chatEnvironmentId` is the computer the chat is on. A link that connects
 * an app has no page here: the phone asks, then opens the app's own sign-in.
 */
export function phoneScreenFor<Id extends string>(
  pathname: string,
  phone: { readonly chatEnvironmentId: Id; readonly hasAccount: boolean },
):
  | { readonly opens: PhoneScreen<Id> }
  | { readonly opens: null; readonly onComputer: string | null }
  | { readonly opens: null; readonly connect: { readonly id: string; readonly name: string } } {
  const app = appToConnect(pathname);
  if (app !== null) {
    // Such an app only returns a sign-in to a browser on the computer itself.
    return app.thisComputerOnly === true
      ? { opens: null, onComputer: "Connections" }
      : { opens: null, connect: { id: app.id, name: app.name } };
  }
  if (COMPUTER_PAGE.has(pathname)) {
    return { opens: { page: "SettingsEnvironmentDetail", environmentId: phone.chatEnvironmentId } };
  }
  const page = Object.hasOwn(PHONE_PAGES, pathname) ? PHONE_PAGES[pathname] : undefined;
  // "Your account" exists only in a build that has an account service.
  if (page !== undefined && (page !== "SettingsAccount" || phone.hasAccount)) {
    return { opens: { page } };
  }
  return {
    opens: null,
    onComputer: Object.hasOwn(COMPUTER_ONLY, pathname) ? COMPUTER_ONLY[pathname]! : null,
  };
}
