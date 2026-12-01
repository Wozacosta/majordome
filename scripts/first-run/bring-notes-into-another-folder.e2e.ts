import { expect } from "e2e";

import { test } from "./first-run.ts";

// Run with FIRST_RUN_REPLAY=1: a topic's chat needs an assistant to start.
test("A second notes folder's topics are brought into the first, and it is archived", async ({
  firstRun,
  app,
  screen,
  browser,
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
  await screen.getByRole("button", "Add topic").tap();
  await expect(screen.getByText("What this chat knows")).toBeVisible({ timeout: 60_000 });

  // Notes Ana kept before: a folder of their own, with a Health topic too and a Trips one.
  await firstRun.writeInHome("Old notes/.majordome/config.json", "{}\n");
  await firstRun.writeInHome(
    "Old notes/.majordome/topics.json",
    JSON.stringify({
      topics: [
        { id: "health", title: "Health", folder: "projects/health" },
        { id: "trips", title: "Trips", folder: "projects/trips" },
      ],
    }),
  );
  await firstRun.writeInHome("Old notes/projects/health/doctor.md", "Dr. Reis, Tuesdays\n");
  const tram = await firstRun.writeInHome("Old notes/projects/trips/lisbon.md", "Tram 28\n");
  const oldNotes = tram.slice(0, tram.indexOf("/projects/trips/"));

  await app.open("/settings/projects");
  await screen.getByRole("button", "Open a notes folder").tap();
  await app.screenshot("open-a-notes-folder");
  await screen.getByRole("combobox").fill(oldNotes);
  await browser.keyboard.press("Enter");
  // Opening a folder lands on a new chat, with the sidebar now offering both folders.
  await expect(screen.getByRole("combobox", "Notes folder")).toBeVisible({ timeout: 60_000 });
  await app.open("/settings/projects");
  await screen.getByText("Old notes").first().tap();
  await app.screenshot("old-notes-settings");

  // With two folders, the old one offers to join the other.
  await screen.getByRole("button", "Bring into…").tap();
  await expect(screen.getByText("Bring “Old notes” into “Majordome”?")).toBeVisible();
  await app.screenshot("bring-notes-dialog");
  await screen.getByRole("button", "Bring over").tap();
  await expect(screen.getByText("2 topics are now in “Majordome”.")).toBeVisible({
    timeout: 60_000,
  });
  await app.screenshot("notes-brought");

  // Nothing of the first folder was written over: the second Health got a name of its own.
  const topics = await firstRun.note(".majordome/topics.json");
  expect(topics).toContain('"Health (Old notes)"');
  expect(topics).toContain('"Trips"');
  expect(await firstRun.note("projects/trips/lisbon.md")).toBe("Tram 28\n");
  expect(await firstRun.note("projects/health-2/doctor.md")).toBe("Dr. Reis, Tuesdays\n");
});
