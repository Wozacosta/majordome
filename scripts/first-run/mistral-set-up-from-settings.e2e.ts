import { expect } from "e2e";

import { test } from "./first-run.ts";

test("An owner sets up Mistral from Settings as far as Mistral's sign-in, then turns it off", async ({
  firstRun,
  app,
  screen,
}) => {
  await firstRun.open();
  await expect(screen.getByText("Hello, I'm Majordome", { exact: false })).toBeVisible({
    timeout: 60_000,
  });

  // AI accounts lists the AIs that are off too, Gemini with its warning.
  await app.open("/settings/providers");
  const setUp = screen.getByRole("button", "Set up: Mistral");
  await expect(setUp).toBeVisible({ timeout: 60_000 });
  await expect(screen.getByRole("button", "Set up: Gemini")).toBeVisible();
  await expect(
    screen.getByText("Google has closed accounts used this way.", { exact: false }),
  ).toBeVisible();
  await app.screenshot("offered");

  // Set up turns Mistral on, which downloads Vibe; the same card as the welcome page's follows.
  await setUp.tap();
  const signIn = screen.getByRole("button", "Sign in: Mistral");
  await expect(signIn).toBeVisible({ timeout: 600_000 });
  await app.screenshot("installed");

  await signIn.tap();
  await expect(screen.getByRole("button", "Open Mistral sign-in")).toBeVisible({
    timeout: 120_000,
  });
  await app.screenshot("sign-in-started");

  // Its switch turns it back off, and the row offers Set up again.
  await screen.getByRole("switch", "Enable Mistral").tap();
  await expect(screen.getByRole("button", "Set up: Mistral")).toBeVisible({ timeout: 60_000 });
  await app.screenshot("off-again");
});
