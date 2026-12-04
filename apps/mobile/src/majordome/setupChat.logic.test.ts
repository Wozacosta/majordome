import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { findSetupChats, isSetupChat, phoneScreenFor } from "./setupChat.logic";

const mac = EnvironmentId.make("mac");
const server = EnvironmentId.make("server");
const notes = ProjectId.make("notes");
const code = ProjectId.make("code");
const thread = ThreadId.make("set-up");

describe("findSetupChats", () => {
  it("finds the notes folder's chat, started or not", () => {
    expect(
      findSetupChats(
        [
          { environmentId: mac, id: code },
          { environmentId: mac, id: notes },
          { environmentId: server, id: notes },
        ],
        [
          { isVault: false },
          { isVault: true, setupThreadId: thread },
          { isVault: true, setupThreadId: null },
        ],
      ),
    ).toEqual([
      { environmentId: mac, projectId: notes, threadId: thread },
      { environmentId: server, projectId: notes, threadId: null },
    ]);
  });

  it("leaves out a computer from before the Set-up chat, and one that has not answered", () => {
    expect(
      findSetupChats(
        [
          { environmentId: mac, id: notes },
          { environmentId: server, id: notes },
        ],
        [{ isVault: true }, null],
      ),
    ).toEqual([]);
  });
});

describe("isSetupChat", () => {
  const chats = [{ environmentId: mac, projectId: notes, threadId: thread }];

  it("matches the chat on its own computer only", () => {
    expect(isSetupChat(chats, "mac", "set-up")).toBe(true);
    expect(isSetupChat(chats, "server", "set-up")).toBe(false);
    expect(isSetupChat(chats, "mac", "another")).toBe(false);
  });
});

describe("phoneScreenFor", () => {
  const phone = { chatEnvironmentId: "mac", hasAccount: true };

  it.each([
    ["/settings/providers", "SettingsProviderAccounts"],
    ["/settings/appearance", "SettingsAppearance"],
    ["/settings/voice", "SettingsVoice"],
    ["/settings/secrets", "SettingsSavedKeys"],
    ["/settings/archived", "SettingsArchive"],
    ["/settings/account", "SettingsAccount"],
    ["/settings/connections", "SettingsEnvironments"],
    ["/settings/phone", "SettingsPhoneNotifications"],
    ["/settings/about", "SettingsAbout"],
    ["/routines", "SettingsScheduledTasks"],
    ["/reminders", "SettingsScheduledTasks"],
  ])("opens the phone's own page for %s", (pathname, page) => {
    expect(phoneScreenFor(pathname, phone)).toEqual({ opens: { page } });
  });

  it("opens the chat's own computer for what the phone keeps on a computer's page", () => {
    expect(phoneScreenFor("/settings/threads", phone)).toEqual({
      opens: { page: "SettingsEnvironmentDetail", environmentId: "mac" },
    });
  });

  it.each([
    ["/settings/backup", "Back up my brain"],
    ["/settings/connectors", "Connections"],
    ["/settings/always-on", "Your servers"],
    ["/settings/private-documents", "Private documents"],
    ["/settings/skills", "Skills"],
    ["/settings/overview", "Status"],
    ["/todos", "To-dos"],
    ["/reading", "Reading list"],
    ["/notes", "Notes"],
  ])("names %s as a page of the computer", (pathname, onComputer) => {
    expect(phoneScreenFor(pathname, phone)).toEqual({ opens: null, onComputer });
  });

  it("connects an app where the chat is, and sends one that needs the computer's browser there", () => {
    expect(phoneScreenFor("/settings/connectors/granola", phone)).toEqual({
      opens: null,
      connect: { id: "granola", name: "Granola" },
    });
    expect(phoneScreenFor("/settings/connectors/canva", phone)).toEqual({
      opens: null,
      onComputer: "Connections",
    });
    expect(phoneScreenFor("/settings/connectors/unknown", phone)).toEqual({
      opens: null,
      onComputer: null,
    });
  });

  it("has no account page in a build with no account service", () => {
    expect(phoneScreenFor("/settings/account", { ...phone, hasAccount: false })).toEqual({
      opens: null,
      onComputer: "Your account",
    });
  });

  it("gives no name to a screen it has never heard of", () => {
    expect(phoneScreenFor("/settings/constructor", phone)).toEqual({
      opens: null,
      onComputer: null,
    });
  });
});
