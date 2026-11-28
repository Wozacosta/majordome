/** How long a "Talk" shortcut waits for the new chat it opens. */
const INTENT_LASTS_MS = 15_000;

let askedAtMs: number | null = null;

/** Home's "Talk" was pressed: the new chat that opens next starts in voice mode. */
export function noteTalk(now = Date.now()): void {
  askedAtMs = now;
}

/** The "Talk" shortcut was used: the same, from the app icon's menu. */
export function noteTalkShortcut(href: string, talkHref: string, now = Date.now()): void {
  if (href === talkHref) noteTalk(now);
}

/** True once, for the new chat that "Talk" opened. */
export function takeTalkIntent(now = Date.now()): boolean {
  const asked = askedAtMs;
  askedAtMs = null;
  return asked !== null && now - asked <= INTENT_LASTS_MS;
}
