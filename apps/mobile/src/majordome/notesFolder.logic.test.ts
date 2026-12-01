import { EnvironmentId, ProjectId } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";

import { notesFolderAction, notesFolderMenu } from "./notesFolder.logic";
import { pickVault, type VaultChoice } from "./today.logic";

const server = EnvironmentId.make("server");
const choice = (id: string, linked: boolean | undefined, environmentId = server): VaultChoice => ({
  environmentId,
  projectId: ProjectId.make(id),
  title: id,
  linked,
});
const ref = (vault: VaultChoice) => ({
  environmentId: vault.environmentId,
  projectId: vault.projectId,
});

it("shows the notes kept in step with the owner's computer, not the first folder found", () => {
  const fresh = choice("fresh", false);
  const brain = choice("brain", true);
  expect(pickVault([fresh, brain], undefined, null)?.title).toBe("brain");
  // The owner's pick wins, and one folder needs no picking.
  expect(pickVault([fresh, brain], ref(fresh), null)?.title).toBe("fresh");
  expect(pickVault([fresh], undefined, null)?.title).toBe("fresh");
  expect(pickVault([], ref(fresh), null)).toBeNull();
  // With no folder linked to a computer, the first one.
  expect(pickVault([fresh, choice("other", false)], undefined, null)?.title).toBe("fresh");
});

it("keeps the folder shown last until the computer has said which one is linked", () => {
  const fresh = choice("fresh", undefined);
  const brain = choice("brain", undefined);
  expect(pickVault([fresh, brain], undefined, ref(brain))?.title).toBe("brain");
  expect(pickVault([fresh, brain], undefined, null)?.title).toBe("fresh");
  expect(
    pickVault([choice("fresh", false), choice("brain", true)], undefined, ref(fresh))?.title,
  ).toBe("brain");
});

it("lists each folder, then the way to bring another on the same computer into the shown one", () => {
  const fresh = choice("fresh", false);
  const brain = choice("brain", true);
  const elsewhere = choice("laptop notes", false, EnvironmentId.make("laptop"));
  const choices = [fresh, brain, elsewhere];
  const menu = notesFolderMenu(choices, brain);
  expect(menu.map((item) => [item.title, item.state])).toEqual([
    ["fresh", "off"],
    ["brain", "on"],
    ["laptop notes", "off"],
    ["Bring “fresh” into these notes…", undefined],
  ]);
  expect(notesFolderAction(choices, menu[0]!.id)).toEqual({ do: "show", vault: fresh });
  expect(notesFolderAction(choices, menu[3]!.id)).toEqual({ do: "bring", vault: fresh });
  expect(notesFolderAction(choices, "something-else")).toBeNull();
});
