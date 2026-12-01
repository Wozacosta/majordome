import { expect } from "e2e";

import { files, NOTES_FOLDER } from "./majordome.ts";
import { test, WEB } from "./t3.ts";

test(
  "Removing a topic can delete its notes too, after saying what goes, and Undo brings them back",
  WEB,
  async ({ t3, app, screen }) => {
    const notes = await t3.project("Notes", {
      ...NOTES_FOLDER,
      ".majordome/topics.json": JSON.stringify({
        topics: [
          { id: "garden", title: "Garden", folder: "projects/garden" },
          { id: "accounting", title: "Accounting", folder: "accounting" },
        ],
      }),
      "projects/garden/log.md": "## 2026-11-10\nPlanted tomatoes along the south wall.\n",
      "projects/garden/plan.pdf": "pdf",
      "accounting/log.md": "Paid the accountant.\n",
    });
    await t3.open();

    await screen.getByRole("button", "More for Garden").tap();
    await screen.getByText("Remove topic").tap();
    // Nothing is deleted unless asked: the notes stay by default.
    await expect(
      screen.getByText("Its notes stay in projects/garden.", { exact: false }),
    ).toBeVisible();
    await app.screenshot("remove-keeps-notes");

    await screen.getByRole("checkbox", "Delete its notes too (1 note)").tap();
    await expect(screen.getByText("1 file kept with the notes goes too.")).toBeVisible();
    await expect(screen.getByText("Back up first")).toBeVisible();
    await app.screenshot("remove-and-delete-notes");

    await screen.getByRole("button", "Remove and delete notes").tap();
    await expect(screen.getByText("Garden and its notes are deleted")).toBeVisible();
    await app.screenshot("deleted-with-undo");
    expect(await files.list(`${notes}/projects`)).toEqual([]);
    expect(await files.read(`${notes}/accounting/log.md`)).toBe("Paid the accountant.\n");

    await screen.getByRole("button", "Undo").tap();
    await expect(screen.getByText("Garden and its notes are back")).toBeVisible();
    await expect(screen.getByRole("button", "More for Garden")).toBeVisible();
    expect(await files.read(`${notes}/projects/garden/plan.pdf`)).toBe("pdf");
    await app.screenshot("brought-back");
  },
);
