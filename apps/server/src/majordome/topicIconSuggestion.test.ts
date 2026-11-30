import { MAJORDOME_TOPIC_ICONS } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { buildTopicIconPrompt, resolveTopicIconAnswer } from "./topicIconSuggestion.ts";

describe("buildTopicIconPrompt", () => {
  it("gives the topic and every icon", () => {
    const prompt = buildTopicIconPrompt({ title: "Ana's garden", folder: "projects/garden" });
    expect(prompt).toContain("<topic_name>\nAna's garden\n</topic_name>");
    expect(prompt).toContain("<topic_folder>\nprojects/garden\n</topic_folder>");
    for (const icon of MAJORDOME_TOPIC_ICONS) expect(prompt).toContain(`- ${icon}: `);
  });
});

describe("resolveTopicIconAnswer", () => {
  it("takes one of the icons, however the model dressed it", () => {
    expect(resolveTopicIconAnswer("shirt")).toBe("shirt");
    expect(resolveTopicIconAnswer("  `Paw-Print`.\nBecause pets.")).toBe("paw-print");
    expect(resolveTopicIconAnswer('"film"')).toBe("film");
    expect(resolveTopicIconAnswer("hash")).toBe("hash");
  });

  it("refuses anything else", () => {
    expect(resolveTopicIconAnswer("rocket")).toBeNull();
    expect(resolveTopicIconAnswer("")).toBeNull();
    expect(resolveTopicIconAnswer("The icon is shirt")).toBeNull();
  });
});
