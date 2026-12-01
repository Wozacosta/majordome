import { expect } from "e2e";

import { NOTES_FOLDER } from "./majordome.ts";
import { test, WEB } from "./t3.ts";

test(
  "The topic search offers to start a topic when none has the name typed",
  WEB,
  async ({ t3, app, browser, screen }) => {
    await t3.project("Notes", {
      ...NOTES_FOLDER,
      ".majordome/topics.json": JSON.stringify({
        topics: [{ id: "garden", title: "Garden", folder: "projects/garden" }],
      }),
      "projects/garden/log.md": "Planted tomatoes.\n",
    });
    await t3.open();

    await expect(screen.getByRole("button", "More for Garden")).toBeVisible();
    await browser.keyboard.press("ControlOrMeta+k");
    await browser.keyboard.type("go to a topic");
    await screen.getByText("Go to a topic").tap();
    await screen.getByPlaceholder("Go to a topic…").fill("Sailing");
    await expect(screen.getByText("New topic “Sailing”")).toBeVisible();
    await app.screenshot("search-offers-new-topic");

    // The screenshot took the focus from the search box.
    await screen.getByRole("combobox").tap();
    await browser.keyboard.press("Enter");
    await expect(screen.getByRole("textbox", "Name")).toHaveValue("Sailing");
    await app.screenshot("new-topic-named");
  },
);
