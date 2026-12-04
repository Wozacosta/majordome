import type {
  MajordomeReadingItem,
  MajordomeReadingKind,
  MajordomeReadingSubject,
} from "@t3tools/contracts";
import {
  NO_SUBJECT,
  READING_KIND_LABELS,
  type ReadingFilters,
  type ReadingSnoozeChoice,
  isReadingSnoozed,
  readingAddedWords,
  readingBackOnWords,
  readingLengthWords,
} from "@t3tools/shared/majordomeReadingList";

/** A menu entry as the native menu takes it. */
export interface ReadingMenuAction {
  readonly id: string;
  readonly title: string;
  readonly image?: string;
  readonly state?: "on" | "off";
  readonly attributes?: { readonly destructive?: boolean };
  readonly subactions?: Array<ReadingMenuAction>;
}

/** What a row's menu asked for. */
export type ReadingRowChoice =
  | { readonly kind: "star"; readonly starred: boolean }
  | { readonly kind: "snooze"; readonly until: ReadingSnoozeChoice }
  | { readonly kind: "wake" }
  | { readonly kind: "subject"; readonly subjectId: string | null }
  | { readonly kind: "tag" }
  | { readonly kind: "note" }
  | { readonly kind: "ask" }
  | { readonly kind: "unfinish" }
  | { readonly kind: "remove" }
  | { readonly kind: "restore" }
  | { readonly kind: "delete" };

const SUBJECT_PREFIX = "subject:";
const SNOOZES: ReadonlyArray<readonly [ReadingSnoozeChoice, string]> = [
  ["tomorrow", "Until tomorrow"],
  ["week", "Until next week"],
  ["month", "For a month"],
];

/** A row's menu: what can be done to one saved thing, going by where it is now. */
export function readingRowMenu(
  item: MajordomeReadingItem,
  subjects: ReadonlyArray<MajordomeReadingSubject>,
  now: Date,
): Array<ReadingMenuAction> {
  if (item.deletedAt !== undefined) {
    return [
      { id: "restore", title: "Put back", image: "arrow.uturn.backward" },
      {
        id: "delete",
        title: "Delete for good",
        image: "trash",
        attributes: { destructive: true },
      },
    ];
  }
  const finished = item.doneAt !== undefined;
  return [
    ...(finished
      ? [{ id: "unfinish", title: "Not finished after all", image: "arrow.uturn.backward" }]
      : []),
    item.starred === true
      ? { id: "unstar", title: "Remove the star", image: "star" }
      : { id: "star", title: "Star", image: "star" },
    ...(finished
      ? []
      : isReadingSnoozed(item, now)
        ? [{ id: "wake", title: "Wake it now", image: "sun.max" }]
        : [
            {
              id: "snooze",
              title: "Snooze",
              image: "moon",
              subactions: SNOOZES.map(([until, title]) => ({ id: `snooze:${until}`, title })),
            },
          ]),
    ...(subjects.length === 0
      ? []
      : [
          {
            id: "subject",
            title: "Subject",
            image: "folder",
            subactions: [
              ...subjects.map((subject) => ({
                id: `${SUBJECT_PREFIX}${subject.id}`,
                title: subject.name,
                state: item.subjectId === subject.id ? ("on" as const) : ("off" as const),
              })),
              {
                id: `${SUBJECT_PREFIX}`,
                title: "No subject",
                state: subjects.some((subject) => subject.id === item.subjectId)
                  ? ("off" as const)
                  : ("on" as const),
              },
            ],
          },
        ]),
    { id: "tag", title: "Add a tag", image: "tag" },
    {
      id: "note",
      title: item.notes === undefined ? "Add a note" : "Change the note",
      image: "pencil",
    },
    { id: "ask", title: "Ask the assistant about this", image: "bubble.left" },
    { id: "remove", title: "Remove", image: "trash", attributes: { destructive: true } },
  ];
}

/** What the pressed entry of `readingRowMenu` means; null for one that is not its own. */
export function readingRowChoice(actionId: string): ReadingRowChoice | null {
  if (actionId === "star") return { kind: "star", starred: true };
  if (actionId === "unstar") return { kind: "star", starred: false };
  if (actionId.startsWith("snooze:")) {
    const until = SNOOZES.find(([choice]) => `snooze:${choice}` === actionId)?.[0];
    return until === undefined ? null : { kind: "snooze", until };
  }
  if (actionId.startsWith(SUBJECT_PREFIX)) {
    const subjectId = actionId.slice(SUBJECT_PREFIX.length);
    return { kind: "subject", subjectId: subjectId === "" ? null : subjectId };
  }
  switch (actionId) {
    case "wake":
    case "tag":
    case "note":
    case "ask":
    case "unfinish":
    case "remove":
    case "restore":
    case "delete":
      return { kind: actionId };
    default:
      return null;
  }
}

const KIND_PREFIX = "kind:";
const TAG_PREFIX = "tag:";

/** The Filter button's menu: what narrows the whole list, with what is chosen ticked. */
export function readingFilterMenu(input: {
  readonly filters: ReadingFilters;
  readonly subjects: ReadonlyArray<MajordomeReadingSubject>;
  readonly kinds: ReadonlyArray<MajordomeReadingKind>;
  readonly tags: ReadonlyArray<string>;
}): Array<ReadingMenuAction> {
  const { filters } = input;
  const ticked = (on: boolean) => (on ? ("on" as const) : ("off" as const));
  return [
    { id: "finished", title: "Show finished", state: ticked(!filters.hideFinished) },
    ...(input.subjects.length === 0
      ? []
      : [
          {
            id: "subject",
            title: "Subject",
            image: "folder",
            subactions: [
              {
                id: `${SUBJECT_PREFIX}`,
                title: "Every subject",
                state: ticked(filters.subject == null),
              },
              ...input.subjects.map((subject) => ({
                id: `${SUBJECT_PREFIX}${subject.id}`,
                title: subject.name,
                state: ticked(filters.subject === subject.id),
              })),
              {
                id: `${SUBJECT_PREFIX}${NO_SUBJECT}`,
                title: "No subject",
                state: ticked(filters.subject === NO_SUBJECT),
              },
            ],
          },
        ]),
    ...(input.kinds.length < 2
      ? []
      : [
          {
            id: "kind",
            title: "Kind",
            image: "doc.text",
            subactions: [
              { id: `${KIND_PREFIX}`, title: "Every kind", state: ticked(filters.kind === null) },
              ...input.kinds.map((kind) => ({
                id: `${KIND_PREFIX}${kind}`,
                title: READING_KIND_LABELS[kind],
                state: ticked(filters.kind === kind),
              })),
            ],
          },
        ]),
    ...(input.tags.length === 0
      ? []
      : [
          {
            id: "tag",
            title: "Tag",
            image: "tag",
            subactions: [
              { id: `${TAG_PREFIX}`, title: "Every tag", state: ticked(filters.tag === null) },
              ...input.tags.map((tag) => ({
                id: `${TAG_PREFIX}${tag}`,
                title: `#${tag}`,
                state: ticked(filters.tag === tag),
              })),
            ],
          },
        ]),
  ];
}

/** The filters once an entry of `readingFilterMenu` is pressed. */
export function withReadingFilterChoice(
  filters: ReadingFilters,
  actionId: string,
  kinds: ReadonlyArray<MajordomeReadingKind>,
): ReadingFilters {
  if (actionId === "finished") return { ...filters, hideFinished: !filters.hideFinished };
  if (actionId.startsWith(SUBJECT_PREFIX)) {
    const subject = actionId.slice(SUBJECT_PREFIX.length);
    return { ...filters, subject: subject === "" ? null : subject };
  }
  if (actionId.startsWith(KIND_PREFIX)) {
    const kind = kinds.find((candidate) => candidate === actionId.slice(KIND_PREFIX.length));
    return { ...filters, kind: kind ?? null };
  }
  if (actionId.startsWith(TAG_PREFIX)) {
    const tag = actionId.slice(TAG_PREFIX.length);
    return { ...filters, tag: tag === "" ? null : tag };
  }
  return filters;
}

/** What narrows the list now, in words, each with the filters once it is taken off. */
export function activeReadingFilters(
  filters: ReadingFilters,
  subjects: ReadonlyArray<MajordomeReadingSubject>,
): ReadonlyArray<{ readonly label: string; readonly without: ReadingFilters }> {
  const subject =
    filters.subject == null
      ? null
      : filters.subject === NO_SUBJECT
        ? "No subject"
        : (subjects.find((candidate) => candidate.id === filters.subject)?.name ?? null);
  return [
    ...(subject === null ? [] : [{ label: subject, without: { ...filters, subject: null } }]),
    ...(filters.kind === null
      ? []
      : [{ label: READING_KIND_LABELS[filters.kind], without: { ...filters, kind: null } }]),
    ...(filters.tag === null
      ? []
      : [{ label: `#${filters.tag}`, without: { ...filters, tag: null } }]),
  ];
}

/** The small line under a row's title: where it is from, how long it takes, when it was saved. */
export function readingRowMeta(item: MajordomeReadingItem, now: Date): string {
  const when = isReadingSnoozed(item, now)
    ? readingBackOnWords(item.snoozedUntil ?? "", now)
    : readingAddedWords(item.addedAt, now);
  return [item.site, readingLengthWords(item), when]
    .filter((part) => part !== undefined && part !== null && part !== "")
    .join(" · ");
}
