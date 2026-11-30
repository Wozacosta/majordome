import { expect } from "e2e";

import { test } from "./first-run.ts";

// Run with FIRST_RUN_REPLAY=1: a topic's chat needs an assistant to start. The replay assistant
// cannot pick icons; the model's pick is covered by MajordomeTopics.test.ts.
test("The icon picker offers the full set, and the icon chosen is kept", async ({
  firstRun,
  app,
  screen,
}) => {
  await firstRun.open();
  await expect(screen.getByText("Hello, I'm Majordome", { exact: false })).toBeVisible({
    timeout: 60_000,
  });
  await screen.getByLabel("What should I call you?").fill("Ana Costa");
  await screen.getByRole("button", "Continue").tap();
  await screen.getByRole("button", "Start new notes").tap();
  await screen.getByRole("button", "Not now, open Today").tap();

  const offer = screen.getByRole("region", "Start a topic");
  await expect(offer).toBeVisible({ timeout: 60_000 });
  await offer.getByRole("button", "Health").tap();
  await screen.getByLabel("Name").fill("Fashion week");
  await screen.getByRole("button", "Add topic").tap();
  await expect(screen.getByText("What this chat knows")).toBeVisible({ timeout: 60_000 });
  await app.screenshot("fashion-topic");

  await screen.getByRole("button", "More for Fashion week").first().tap();
  await screen.getByRole("menuitem", "Change icon").tap();
  const icons = screen.getByRole("group", "Icons");
  await expect(icons.getByRole("button", "Clothes")).toBeVisible();
  await expect(icons.getByRole("button", "Pets")).toBeVisible();
  await app.screenshot("icon-picker");
  await icons.getByRole("button", "Pets").tap();
  await expect(icons).toBeHidden();
  expect(await firstRun.note(".majordome/topics.json")).toContain('"icon": "paw-print"');
  await app.screenshot("pets-icon");
});
