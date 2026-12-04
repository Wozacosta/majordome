// @effect-diagnostics nodeBuiltinImport:off
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

import { expect } from "e2e";

import { T3_HOME } from "../e2e.config.ts";
import { NOTES_FOLDER } from "./majordome.ts";
import { SECOND_HOME, startSecondServer } from "./second-server.ts";
import { test, WEB } from "./t3.ts";

const storeOf = (home: string) => NodePath.join(home, "userdata", "majordome", "connections.json");
const STORE = storeOf(T3_HOME);

/** Granola as a server keeps it after a sign-in. The sign-in itself needs Granola's own site. */
const connected = {
  granola: {
    name: "Granola",
    server: {
      resource: "https://mcp.granola.ai/mcp",
      issuer: "https://mcp-auth.granola.ai",
      authorizationEndpoint: "https://mcp-auth.granola.ai/oauth2/authorize",
      tokenEndpoint: "https://mcp-auth.granola.ai/oauth2/token",
      registrationEndpoint: "https://mcp-auth.granola.ai/oauth2/register",
      revocationEndpoint: null,
      scope: "mcp offline_access",
      namesItselfInCallback: true,
    },
    clientId: "client-scenario",
    state: "connected",
    addedAt: "2026-11-28T00:00:00.000Z",
    routinesMayChange: false,
  },
};

const connect = (home: string) => {
  NodeFS.mkdirSync(NodePath.dirname(storeOf(home)), { recursive: true });
  NodeFS.writeFileSync(storeOf(home), JSON.stringify(connected));
};

test(
  "Asked for an app that is not connected, the assistant gives a link that opens it ready to connect",
  WEB,
  async ({ t3, app, screen, browser }) => {
    NodeFS.rmSync(STORE, { force: true });
    const notes = await t3.project("Notes", NOTES_FOLDER);
    const thread = await t3.thread({
      project: notes,
      title: "Granola access",
      messages: ["do you have granola access?"],
      model: "connect-app",
    });
    await t3.open(thread);

    const link = screen.getByRole("link", "Connect Granola");
    await expect(link).toBeVisible({ timeout: 30_000 });
    await app.screenshot("connect-link-in-chat");
    await link.tap();

    await expect(screen.getByRole("heading", "Connections", { level: 1 })).toBeVisible();
    // The asked app leads the page, above the AI accounts, and is no longer in the catalogue.
    const asked = browser.locator('[data-asked-app="granola"]');
    await expect(asked.getByRole("button", "Connect")).toBeVisible({ timeout: 30_000 });
    await expect(browser.locator('[data-connection="Granola"]')).toHaveCount(1);
    await expect(browser.locator('[data-connection="Notion"]')).toBeVisible();
    await app.screenshot("asked-app-leads-the-page");
  },
);

test(
  "An app connected on one computer offers to connect on the other, until it is connected there",
  WEB,
  async ({ t3, app, screen, browser }) => {
    NodeFS.rmSync(storeOf(SECOND_HOME), { force: true });
    connect(T3_HOME);
    const server = startSecondServer(app.baseUrl ?? "");
    try {
      const { host, token } = await server.ready;
      await t3.open("/settings/connections");
      await screen.getByRole("button", "Add a computer").tap();
      const dialog = screen.getByRole("dialog");
      await dialog.getByPlaceholder("backend.example.com").fill(host);
      await dialog.getByPlaceholder("PAIRCODE").fill(token);
      await dialog.getByRole("button", "Add a computer").tap();
      await screen.getByRole("button", "List", { exact: true }).tap();
      await expect(screen.getByRole("button", "More actions for Scenario")).toBeVisible({
        timeout: 60_000,
      });

      await t3.open("/settings/connectors");
      const card = browser.locator('[data-connection="Granola"]');
      await expect(card.getByText("Connected")).toBeVisible({ timeout: 30_000 });
      const also = card.getByRole("button", "Also connect on Scenario");
      await expect(also).toBeVisible({ timeout: 30_000 });
      await app.screenshot("also-connect-on-the-other-computer");

      connect(SECOND_HOME);
      await t3.open("/settings/connectors");
      await expect(card.getByText("Connected")).toBeVisible({ timeout: 30_000 });
      await expect(also).toHaveCount(0);
    } finally {
      await server.stop();
      NodeFS.rmSync(STORE, { force: true });
    }
  },
);
