import {
  BUTLER_CATS,
  type ButlerCat,
  type ButlerCatMood,
  butlerCatFor,
  butlerCatSvg,
} from "@t3tools/shared/majordomeButlerCats";

import { cn } from "~/lib/utils";

const SOURCES = new Map<string, string>();

function source(cat: ButlerCat, mood: ButlerCatMood): string {
  const key = `${cat}:${mood}`;
  let src = SOURCES.get(key);
  if (src === undefined) {
    src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(butlerCatSvg(cat, mood))}`;
    SOURCES.set(key, src);
  }
  return src;
}

function Sticker({
  cat,
  mood,
  className,
}: {
  readonly cat: ButlerCat;
  readonly mood: ButlerCatMood;
  readonly className?: string | undefined;
}) {
  return (
    <img
      src={source(cat, mood)}
      alt=""
      aria-hidden
      draggable={false}
      className={cn("shrink-0 select-none", className)}
      data-butler-cat={`${cat}-${mood}`}
    />
  );
}

/** One of the two cats, holding a letter: shown on a request only the owner can answer. */
export function AskingButlerCat({
  requestKey,
  className,
}: {
  readonly requestKey: string;
  readonly className?: string | undefined;
}) {
  return <Sticker cat={butlerCatFor(requestKey)} mood="asks" className={className} />;
}

/** Both cats asleep: shown where there is nothing to do yet. */
export function AsleepButlerCats({ className }: { readonly className?: string }) {
  return (
    <div className={cn("flex gap-1", className)} aria-hidden>
      {BUTLER_CATS.map((cat) => (
        <Sticker key={cat} cat={cat} mood="asleep" className="size-14" />
      ))}
    </div>
  );
}
