import { describe, expect, it } from "vite-plus/test";

import { BUTLER_CATS, butlerCatFor, butlerCatSvg } from "./majordomeButlerCats.ts";

describe("butler cats", () => {
  it("draws each cat in each mood with its own bowtie and clip", () => {
    for (const cat of BUTLER_CATS) {
      for (const mood of ["asks", "blink", "happy", "asleep", "awake"] as const) {
        const svg = butlerCatSvg(cat, mood);
        expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
        expect(svg).toContain(`clip-path="url(#butler-${cat}-${mood})"`);
        expect(svg).toContain(cat === "cream" ? "#2fbf6f" : "#c8453b");
      }
    }
  });

  it("snores only asleep, and holds the letter only while it brings a request", () => {
    expect(butlerCatSvg("cream", "asleep")).toContain("M80 12H92L80 26H92");
    expect(butlerCatSvg("cream", "awake")).not.toContain("M80 12H92L80 26H92");
    expect(butlerCatSvg("cream", "awake")).not.toContain("translate(88 91)");
    expect(butlerCatSvg("ginger", "happy")).toContain("translate(88 91)");
  });

  it("sends the same cat for the same request, and both over several", () => {
    expect(butlerCatFor("item-1")).toBe(butlerCatFor("item-1"));
    const cats = new Set(["a", "b", "c", "d"].map(butlerCatFor));
    expect(cats).toEqual(new Set(BUTLER_CATS));
  });
});
