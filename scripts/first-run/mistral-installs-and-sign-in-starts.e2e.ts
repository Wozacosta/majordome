import { expect } from "e2e";

import { test } from "./first-run.ts";

test("A new owner sets up Mistral from the welcome page as far as Mistral's sign-in", async ({
  firstRun,
  app,
  screen,
}) => {
  await firstRun.open();
  await expect(screen.getByText("Hello, I'm Majordome", { exact: false })).toBeVisible({
    timeout: 60_000,
  });

  await screen.getByRole("button", "Skip").tap();
  // Mistral is offered beside the others before anything is on the machine, with no warning.
  await expect(screen.getByRole("button", "Install: Claude")).toBeVisible({ timeout: 60_000 });
  const setUp = screen.getByRole("button", "Set up: Mistral");
  await expect(setUp).toBeVisible();
  await app.screenshot("four-offered");

  // Turning it on downloads Vibe, Mistral's own program; the card moves on once it is there.
  await setUp.tap();
  const signIn = screen.getByRole("button", "Sign in: Mistral");
  await expect(signIn).toBeVisible({ timeout: 600_000 });
  await app.screenshot("installed");

  await signIn.tap();
  // Mistral's page is not driven: the run stops once the link to it shows, the one Vibe opened.
  await expect(screen.getByRole("button", "Open Mistral sign-in")).toBeVisible({
    timeout: 120_000,
  });
  await app.screenshot("sign-in-started");
});
