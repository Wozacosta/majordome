import { describe, expect, it } from "vite-plus/test";
import {
  chatTitle,
  hostedServerKind,
  hostedServerName,
  isOfferedOn,
  isT3CodeHome,
  isUntitledChatTitle,
  keepsClaudeSignInToken,
  majordomeAisLeftOut,
  majordomeAisOn,
  majordomeMachineKind,
} from "./majordome.ts";

describe("a chat not named yet", () => {
  it("reads New chat, whichever way it was stored", () => {
    expect(chatTitle("New thread")).toBe("New chat");
    expect(chatTitle("New chat")).toBe("New chat");
    expect(chatTitle("Taxes")).toBe("Taxes");
  });

  it("counts as not named under both spellings, so its first message names it", () => {
    expect(isUntitledChatTitle("New thread")).toBe(true);
    expect(isUntitledChatTitle("New chat")).toBe(true);
    expect(isUntitledChatTitle("New threads")).toBe(false);
  });
});

describe("isT3CodeHome", () => {
  it.each([
    ["/Users/alice/.t3", "/Users/alice"],
    ["/Users/alice/.t3/", "/Users/alice"],
    ["/Users/alice/.t3/dev", "/Users/alice"],
    ["/Users/alice/.t3/dev/", "/Users/alice/"],
    ["C:\\Users\\alice\\.t3", "C:\\Users\\alice"],
    ["C:\\Users\\alice\\.t3\\dev\\", "C:\\Users\\alice"],
  ])("refuses %s for home %s", (baseDir, home) => {
    expect(isT3CodeHome(baseDir, home)).toBe(true);
  });

  it.each([
    "/Users/alice/.t3/projects/x",
    "/Users/alice/.t3/worktrees/x/.t3",
    "/Users/alice/.t3/userdata",
    "/Users/alice/.majordome",
    "/Users/alice/.majordome/dev",
    "/Users/bob/.t3",
  ])("allows %s", (baseDir) => {
    expect(isT3CodeHome(baseDir, "/Users/alice")).toBe(false);
  });
});

describe("hostedServerName", () => {
  it("names a server Majordome hosts only when its creation said so", () => {
    expect(hostedServerName({ MAJORDOME_HOSTED: "1" })).toBe("Majordome server");
    expect(hostedServerName({ MAJORDOME_HOSTED: " true " })).toBe("Majordome server");
    expect(hostedServerName({ MAJORDOME_HOSTED: "0" })).toBeNull();
    expect(hostedServerName({})).toBeNull();
  });
});

describe("the AIs a server offers", () => {
  const names = (environment: Record<string, string>) =>
    majordomeAisOn(environment).map((ai) => ai.name);

  it("offers Claude and Mistral alone on a paid server", () => {
    const paid = { MAJORDOME_HOSTED: "1", MAJORDOME_HOSTED_KIND: "paid" };
    expect(hostedServerKind(paid)).toBe("paid");
    expect(names(paid)).toEqual(["Claude", "Mistral"]);
    expect(isOfferedOn(paid, { driver: "codex" })).toBe(false);
    expect(isOfferedOn(paid, { driver: "antigravity" })).toBe(false);
    expect(isOfferedOn(paid, { driver: "claudeAgent" })).toBe(true);
    expect(isOfferedOn(paid, { driver: "acpRegistry", registryAgentId: "mistral-vibe" })).toBe(
      true,
    );
    // Nor anything else, such as Cursor or ChatGPT through the ACP Registry.
    expect(isOfferedOn(paid, { driver: "cursor" })).toBe(false);
    expect(isOfferedOn(paid, { driver: "acpRegistry", registryAgentId: "codex-acp" })).toBe(false);
    expect(isOfferedOn({ MAJORDOME_HOSTED: "1" }, { driver: "cursor" })).toBe(true);
  });

  it("offers all four on an invite server, one made before the kind was set, and the owner's own", () => {
    const all = ["Claude", "ChatGPT", "Gemini", "Mistral"];
    expect(names({ MAJORDOME_HOSTED: "1", MAJORDOME_HOSTED_KIND: "invite" })).toEqual(all);
    expect(hostedServerKind({ MAJORDOME_HOSTED: "1" })).toBe("invite");
    expect(names({ MAJORDOME_HOSTED: "1" })).toEqual(all);
    expect(hostedServerKind({ MAJORDOME_HOSTED_KIND: "paid" })).toBeNull();
    expect(names({ MAJORDOME_HOSTED_KIND: "paid" })).toEqual(all);
    expect(names({})).toEqual(all);
  });

  it("counts a kind it does not know as paid, the narrower offer", () => {
    expect(hostedServerKind({ MAJORDOME_HOSTED: "1", MAJORDOME_HOSTED_KIND: "Store" })).toBe(
      "paid",
    );
  });

  it("tells the AIs a server leaves out from the accounts it reports", () => {
    expect(majordomeAisLeftOut([])).toEqual(new Set());
    const left = majordomeAisLeftOut([
      { driver: "claudeAgent" },
      { driver: "acpRegistry", registryAgentId: "mistral-vibe" },
      { driver: "cursor" },
    ]);
    expect([...left].map((ai) => ai.name)).toEqual(["ChatGPT", "Gemini"]);
    // A server that reports ChatGPT limits nothing, such as an older one with no Mistral yet.
    expect(majordomeAisLeftOut([{ driver: "claudeAgent" }, { driver: "codex" }])).toEqual(
      new Set(),
    );
  });

  it("keeps a pasted Claude sign-in token only on a server the owner runs", () => {
    expect(keepsClaudeSignInToken({})).toBe(true);
    expect(keepsClaudeSignInToken({ MAJORDOME_HOSTED: "1" })).toBe(false);
    expect(keepsClaudeSignInToken({ MAJORDOME_HOSTED: "1", MAJORDOME_HOSTED_KIND: "paid" })).toBe(
      false,
    );
  });
});

describe("majordomeMachineKind", () => {
  it("draws a hosted server as a cloud and the owner's own as a server, whatever was detected", () => {
    // A rented server is a virtual machine, which detection calls a cloud.
    expect(majordomeMachineKind({ hosted: false, label: "Your server", detected: "cloud" })).toBe(
      "server",
    );
    // A hosted server does not look like a virtual machine from inside.
    expect(
      majordomeMachineKind({ hosted: true, label: "Majordome server", detected: "server" }),
    ).toBe("cloud");
    // The owner's computer keeps what it is.
    expect(majordomeMachineKind({ hosted: false, label: "Studio", detected: "laptop" })).toBe(
      "laptop",
    );
  });
});
