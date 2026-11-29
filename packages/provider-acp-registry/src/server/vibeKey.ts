import * as NodeOS from "node:os";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import * as HostProcess from "@t3tools/shared/HostProcess";
import type { AcpRegistrySettings } from "../settings.ts";

const KEY_NAME = "MISTRAL_API_KEY";
const KEYCHAIN_SERVICE = "ai.mistral.vibe";

/** Mistral's agent, from the registry or run from a path. */
export const isMistralVibe = (settings: AcpRegistrySettings): boolean =>
  settings.agentId === "mistral-vibe" ||
  (settings.source === "local" &&
    /^(?:mistral-)?vibe(?:-acp)?(\.exe|\.cmd)?$/i.test(
      settings.commandPath.split(/[\\/]/).pop() ?? "",
    ));

/** `.env` text without the key's line; null when the key was not there. */
export function withoutVibeKey(text: string): string | null {
  const lines = text.split("\n");
  const kept = lines.filter(
    (line) => !new RegExp(`^\\s*(?:export\\s+)?${KEY_NAME}\\s*=`).test(line),
  );
  return kept.length === lines.length ? null : kept.join("\n");
}

/**
 * Vibe has no sign-out: its sign-in page saves a Mistral key in the system keychain, or in
 * `$VIBE_HOME/.env` where there is none (a Linux server). Signing out removes both, and the plan
 * Vibe cached for that key.
 */
export const forgetVibeKey = Effect.fn("forgetVibeKey")(function* (environment: NodeJS.ProcessEnv) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const home = environment.VIBE_HOME?.trim()
    ? environment.VIBE_HOME
    : path.join(environment.HOME?.trim() ? environment.HOME : NodeOS.homedir(), ".vibe");

  const envFile = path.join(home, ".env");
  const text = yield* fileSystem.readFileString(envFile).pipe(Effect.orElseSucceed(() => null));
  const kept = text === null ? null : withoutVibeKey(text);
  if (kept !== null) yield* fileSystem.writeFileString(envFile, kept);
  yield* fileSystem.remove(path.join(home, "whoami_cache.json")).pipe(Effect.ignore);

  if ((yield* HostProcess.Platform) === "darwin") {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    // Exits 44 when there is no such item, which is already signed out.
    yield* Effect.scoped(
      spawner
        .spawn(
          ChildProcess.make("/usr/bin/security", [
            "delete-generic-password",
            "-s",
            KEYCHAIN_SERVICE,
            "-a",
            KEY_NAME,
          ]),
        )
        .pipe(Effect.flatMap((child) => child.exitCode)),
    ).pipe(Effect.ignore);
  }
});
