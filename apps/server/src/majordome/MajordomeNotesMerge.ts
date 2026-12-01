import {
  CommandId,
  type MajordomeBringNotesInput,
  type MajordomeBringNotesResult,
  MajordomeTopicsError,
} from "@t3tools/contracts";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as SecureRandom from "effect/crypto/SecureRandom";

import * as ProjectService from "../project/ProjectService.ts";
import * as MajordomeTopics from "./MajordomeTopics.ts";

/**
 * "Bring these notes into…": one notes folder's topics move into another on the same computer,
 * and the folder they came from is archived, which hides it and deletes nothing.
 */
export class MajordomeNotesMerge extends Context.Service<
  MajordomeNotesMerge,
  {
    readonly bringInto: (
      input: MajordomeBringNotesInput,
    ) => Effect.Effect<MajordomeBringNotesResult, MajordomeTopicsError>;
  }
>()("t3/majordome/MajordomeNotesMerge") {}

const make = Effect.gen(function* () {
  const topics = yield* MajordomeTopics.MajordomeTopics;
  const projects = yield* ProjectService.ProjectService;
  const random = yield* SecureRandom.SecureRandom;

  const bringInto: MajordomeNotesMerge["Service"]["bringInto"] = Effect.fn(
    "MajordomeNotesMerge.bringInto",
  )(function* (input) {
    const brought = yield* topics.bringFrom(input);
    yield* projects
      .update({
        commandId: CommandId.make(`majordome:bring-notes:${yield* random.uuidV4()}`),
        projectId: input.fromProjectId,
        archived: true,
      })
      .pipe(
        Effect.mapError(
          (cause) =>
            new MajordomeTopicsError({
              message:
                "The notes came over, but the folder they came from could not be archived. Archive it in Settings, Notes folders.",
              cause,
            }),
        ),
      );
    return brought;
  });

  return MajordomeNotesMerge.of({ bringInto });
});

export const layer = Layer.effect(MajordomeNotesMerge, make);
