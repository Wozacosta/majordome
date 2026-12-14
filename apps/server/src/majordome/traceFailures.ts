/**
 * Failures in the server's trace files, read line by line with `TraceDiagnostics`' helpers. Its
 * summary counts an error once per span it bubbles through; here each trace's failure counts once,
 * under the outermost span. Never returns span attributes or more than an error's first line.
 */

import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";

import { streamTraceFileLines, toRotatedTracePaths } from "../diagnostics/TraceDiagnostics.ts";

export interface TraceFailure {
  /** The outermost span the failure reached, such as `ws.rpc.majordome.serverMove.issuePairingLink`. */
  readonly name: string;
  /** The first line of the error, without its stack. */
  readonly message: string;
  /** How many traces failed this way in the window: once per request, however deep. */
  readonly count: number;
  /** ISO time of the first and the latest failure in the window. */
  readonly firstAt: string;
  readonly lastAt: string;
  /** The inner spans the same error went through, at most a few. */
  readonly alsoIn: ReadonlyArray<string>;
}

export interface TraceFailureScan {
  readonly failures: ReadonlyArray<TraceFailure>;
  /** Groups past `limit` that were left out. */
  readonly leftOut: number;
  /** Where the window starts. */
  readonly windowFrom: string;
  /** The oldest moment the files still hold, or the window's start when they reach it; null with no spans. */
  readonly coveredFrom: string | null;
  /** The files reach back to the window's start. */
  readonly complete: boolean;
  readonly filesRead: number;
  readonly unreadableFiles: number;
}

const MESSAGE_LIMIT = 300;
const ALSO_IN_LIMIT = 5;
/** The most recent groups always make the list, however rare, so a new failure is never cut. */
const RECENT_SLOTS = 5;
// OTLP's STATUS_CODE_ERROR; the server writes the numeric code as a string.
const OTLP_ERROR_CODES = new Set(["2", "ERROR", "STATUS_CODE_ERROR"]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Nanoseconds since the epoch, as a string or number, to milliseconds; undefined if unreadable. */
const nanosToMillis = (value: unknown): number | undefined => {
  if (typeof value === "string" && /^\d+$/.test(value)) {
    // Past 2^53, so divide exactly before turning it into a number.
    return Number(BigInt(value) / 1_000_000n);
  }
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.floor(value / 1_000_000);
  }
  return undefined;
};

const isStackLine = (line: string) => /^at\s/.test(line) || /^\.\.\.\s*\d+\s+more/.test(line);

/** The first line of an error that is not part of its stack, trimmed and capped. */
const firstLine = (text: string): string => {
  const line =
    text
      .split(/\r?\n/)
      .map((current) => current.trim())
      .find((current) => current.length > 0 && !isStackLine(current)) ?? "";
  return line.length > MESSAGE_LIMIT ? `${line.slice(0, MESSAGE_LIMIT - 1)}…` : line;
};

const effectSpanFailure = (exit: unknown): string | undefined => {
  if (!isRecord(exit) || exit._tag !== "Failure") return undefined;
  const message = firstLine(typeof exit.cause === "string" ? exit.cause : "");
  // A cause that is only an interruption is a fiber being stopped, not something going wrong.
  if (/^InterruptError\b/.test(message)) return undefined;
  return message;
};

const otlpSpanFailure = (status: unknown, events: unknown): string | undefined => {
  const exception = Array.isArray(events)
    ? events.find((event) => isRecord(event) && event.name === "exception")
    : undefined;
  const exceptionAttributes =
    isRecord(exception) && isRecord(exception.attributes) ? exception.attributes : {};
  const errorStatus = isRecord(status) && OTLP_ERROR_CODES.has(String(status.code));
  if (!errorStatus && exception === undefined) return undefined;

  const candidates = [
    isRecord(status) ? status.message : undefined,
    exceptionAttributes["exception.message"],
    exceptionAttributes["exception.type"],
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const line = firstLine(candidate);
      if (line.length > 0) return line;
    }
  }
  return "";
};

interface ParsedSpan {
  /** Start and end in epoch milliseconds. */
  readonly startMs: number;
  readonly endMs: number;
  /** Present only when the span failed. */
  readonly failure?: { readonly name: string; readonly message: string; readonly traceId: string };
}

const parseSpan = (line: string): ParsedSpan | undefined => {
  if (line.trim().length === 0) return undefined;
  let record: unknown;
  try {
    record = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (!isRecord(record)) return undefined;
  const endMs = nanosToMillis(record.endTimeUnixNano);
  if (endMs === undefined) return undefined;
  const startMs = nanosToMillis(record.startTimeUnixNano) ?? endMs;
  const message =
    record.type === "effect-span"
      ? effectSpanFailure(record.exit)
      : record.type === "otlp-span"
        ? otlpSpanFailure(record.status, record.events)
        : undefined;
  if (message === undefined || typeof record.name !== "string") return { startMs, endMs };
  // A span with no trace id is its own trace.
  const traceId =
    typeof record.traceId === "string" && record.traceId !== ""
      ? record.traceId
      : `span:${String(record.spanId)}:${endMs}`;
  return { startMs, endMs, failure: { name: record.name, message, traceId } };
};

interface TraceEntry {
  /** The outermost failing span so far: the earliest to start, then the latest to end. */
  name: string;
  startMs: number;
  endMs: number;
  readonly inner: Set<string>;
}

interface Group {
  readonly name: string;
  readonly message: string;
  count: number;
  firstMs: number;
  lastMs: number;
  readonly alsoIn: Set<string>;
}

const isoOf = (millis: number) =>
  Option.match(DateTime.make(millis), {
    onNone: () => "1970-01-01T00:00:00.000Z",
    onSome: DateTime.formatIso,
  });

/**
 * Collects failed spans one line at a time: each trace's failure once, under its outermost span,
 * then grouped by that span and message.
 */
const makeTraceFailureCollector = (input: { readonly now: number; readonly windowMs: number }) => {
  const from = input.now - input.windowMs;
  const traces = new Map<string, TraceEntry>();
  let oldestMs = Number.POSITIVE_INFINITY;

  const addLine = (line: string) => {
    const span = parseSpan(line);
    if (span === undefined) return;
    oldestMs = Math.min(oldestMs, span.startMs);
    const failure = span.failure;
    if (failure === undefined || span.endMs < from || span.endMs > input.now) return;
    const key = JSON.stringify([failure.traceId, failure.message]);
    const entry = traces.get(key);
    if (entry === undefined) {
      traces.set(key, {
        name: failure.name,
        startMs: span.startMs,
        endMs: span.endMs,
        inner: new Set(),
      });
      return;
    }
    const outer =
      span.startMs < entry.startMs || (span.startMs === entry.startMs && span.endMs > entry.endMs);
    if (outer) {
      if (entry.name !== failure.name) entry.inner.add(entry.name);
      entry.name = failure.name;
      entry.startMs = span.startMs;
      entry.endMs = Math.max(entry.endMs, span.endMs);
    } else if (failure.name !== entry.name) {
      entry.inner.add(failure.name);
    }
  };

  const finish = (limit: number) => {
    const groups = new Map<string, Group>();
    for (const [key, entry] of traces) {
      const [, message] = JSON.parse(key) as [string, string];
      const groupKey = JSON.stringify([entry.name, message]);
      const group = groups.get(groupKey);
      if (group === undefined) {
        groups.set(groupKey, {
          name: entry.name,
          message,
          count: 1,
          firstMs: entry.endMs,
          lastMs: entry.endMs,
          alsoIn: new Set(entry.inner),
        });
      } else {
        group.count += 1;
        group.firstMs = Math.min(group.firstMs, entry.endMs);
        group.lastMs = Math.max(group.lastMs, entry.endMs);
        for (const name of entry.inner) group.alsoIn.add(name);
      }
    }
    const ranked = rankGroups([...groups.values()], limit);
    return {
      failures: ranked.map((group) => ({
        name: group.name,
        message: group.message,
        count: group.count,
        firstAt: isoOf(group.firstMs),
        lastAt: isoOf(group.lastMs),
        alsoIn: [...group.alsoIn].toSorted().slice(0, ALSO_IN_LIMIT),
      })),
      leftOut: Math.max(0, groups.size - ranked.length),
    };
  };

  return {
    addLine,
    /** The oldest moment any span read so far started, or undefined before the first. */
    oldestMs: () => (Number.isFinite(oldestMs) ? oldestMs : undefined),
    finish,
  };
};

const byCount = (left: Group, right: Group) =>
  right.count - left.count ||
  right.lastMs - left.lastMs ||
  left.name.localeCompare(right.name) ||
  left.message.localeCompare(right.message);

const byRecency = (left: Group, right: Group) => right.lastMs - left.lastMs || byCount(left, right);

/**
 * At most `limit` groups, most frequent first, with the `RECENT_SLOTS` most recent always among
 * them: a failure that repeats all day is not pushed out by one-offs, nor a new one by old noise.
 */
const rankGroups = (groups: ReadonlyArray<Group>, limit: number): ReadonlyArray<Group> => {
  const size = Math.max(0, limit);
  const recent = groups.toSorted(byRecency).slice(0, Math.min(RECENT_SLOTS, size));
  const kept = new Set(recent);
  for (const group of groups.toSorted(byCount)) {
    if (kept.size >= size) break;
    kept.add(group);
  }
  return [...kept].toSorted(byCount);
};

/**
 * The failed spans in `ndjson` (one span per line) that ended within `windowMs` of `now`, one per
 * trace, grouped by outermost span and message, at most `limit` groups.
 */
export const scanTraceFailures = (
  ndjson: string,
  input: { readonly now: number; readonly windowMs: number; readonly limit: number },
): ReadonlyArray<TraceFailure> => {
  const collector = makeTraceFailureCollector(input);
  for (const line of ndjson.split("\n")) collector.addLine(line);
  return collector.finish(input.limit).failures;
};

/**
 * `scanTraceFailures` over the trace file at `traceFilePath` and the `maxFiles` rotated copies the
 * trace settings keep, newest first, streamed line by line, stopping once a file reaches back past
 * the window. Says how far back the files actually reach. Never fails: an unreadable file is
 * counted and skipped.
 */
export const recentTraceFailures: (input: {
  readonly traceFilePath: string;
  readonly maxFiles: number;
  readonly now: number;
  readonly windowMs: number;
  readonly limit: number;
}) => Effect.Effect<TraceFailureScan, never, FileSystem.FileSystem> = Effect.fn(
  "traceFailures.recentTraceFailures",
)(function* (input) {
  const fileSystem = yield* FileSystem.FileSystem;
  const from = input.now - input.windowMs;
  const collector = makeTraceFailureCollector(input);
  let filesRead = 0;
  let unreadableFiles = 0;
  for (const path of toRotatedTracePaths(input.traceFilePath, input.maxFiles).toReversed()) {
    const read = yield* streamTraceFileLines(fileSystem, path, collector.addLine).pipe(
      Effect.result,
    );
    if (read._tag === "Failure") {
      unreadableFiles += 1;
      continue;
    }
    // Rotation shifts every copy up, so a missing one means there are no older ones.
    if (!read.success) break;
    filesRead += 1;
    const oldest = collector.oldestMs();
    if (oldest !== undefined && oldest <= from) break;
  }
  const oldest = collector.oldestMs();
  const complete = oldest !== undefined && oldest <= from;
  const { failures, leftOut } = collector.finish(input.limit);
  return {
    failures,
    leftOut,
    windowFrom: isoOf(from),
    coveredFrom: oldest === undefined ? null : isoOf(complete ? from : oldest),
    complete,
    filesRead,
    unreadableFiles,
  };
});
