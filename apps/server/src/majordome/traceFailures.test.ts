import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import { describe, expect } from "vite-plus/test";

import { recentTraceFailures, scanTraceFailures } from "./traceFailures.ts";

const NOW = Date.parse("2026-11-20T12:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const WINDOW = { now: NOW, windowMs: 24 * HOUR, limit: 20 };

const iso = (ms: number) => DateTime.formatIso(DateTime.makeUnsafe(ms));

/** Epoch milliseconds to the nanosecond string the trace file holds. */
const nanos = (ms: number) => `${BigInt(ms) * 1_000_000n}`;

const STACK = [
  "    at fetchWidget (file:///app/server/widgets.ts:12:7)",
  "    at runLoop (file:///app/node_modules/effect/dist/Fiber.js:88:3)",
].join("\n");

let nextTrace = 0;
/** A trace id no other span shares, unless one is given. */
const freshTrace = () => `trace-${(nextTrace += 1)}`.padEnd(32, "0");

const effectSpan = (input: {
  readonly name: string;
  readonly endMs: number;
  readonly startMs?: number;
  readonly traceId?: string;
  readonly exit: Record<string, unknown>;
}) =>
  JSON.stringify({
    type: "effect-span",
    name: input.name,
    traceId: input.traceId ?? freshTrace(),
    spanId: "b".repeat(16),
    sampled: true,
    kind: "internal",
    startTimeUnixNano: nanos(input.startMs ?? input.endMs - 5),
    endTimeUnixNano: nanos(input.endMs),
    durationMs: 5,
    attributes: { "widget.secret": "never shown" },
    events: [],
    links: [],
    exit: input.exit,
  });

const failed = (
  name: string,
  endMs: number,
  cause: string,
  trace?: { readonly traceId: string; readonly startMs: number },
) => effectSpan({ name, endMs, ...trace, exit: { _tag: "Failure", cause } });

const succeeded = (name: string, endMs: number) =>
  effectSpan({ name, endMs, exit: { _tag: "Success" } });

const otlpSpan = (input: {
  readonly name: string;
  readonly endMs: number;
  readonly status: Record<string, unknown>;
  readonly events?: ReadonlyArray<unknown>;
}) =>
  JSON.stringify({
    type: "otlp-span",
    name: input.name,
    traceId: "c".repeat(32),
    spanId: "d".repeat(16),
    sampled: true,
    kind: "client",
    startTimeUnixNano: nanos(input.endMs - 5),
    endTimeUnixNano: nanos(input.endMs),
    durationMs: 5,
    attributes: {},
    resourceAttributes: {},
    scope: { attributes: {} },
    events: input.events ?? [],
    links: [],
    status: input.status,
  });

describe("scanTraceFailures", () => {
  it("groups effect-span failures by name and message and counts them", () => {
    const ndjson = [
      failed("widgets.fetch", NOW - 3 * HOUR, `WidgetError: The widget shop is closed.\n${STACK}`),
      failed("widgets.fetch", NOW - HOUR, `WidgetError: The widget shop is closed.\n${STACK}`),
      failed("widgets.fetch", NOW - 2 * HOUR, `WidgetError: The widget is too heavy.\n${STACK}`),
    ].join("\n");
    expect(scanTraceFailures(ndjson, WINDOW)).toEqual([
      {
        name: "widgets.fetch",
        message: "WidgetError: The widget shop is closed.",
        count: 2,
        firstAt: iso(NOW - 3 * HOUR),
        lastAt: iso(NOW - HOUR),
        alsoIn: [],
      },
      {
        name: "widgets.fetch",
        message: "WidgetError: The widget is too heavy.",
        count: 1,
        firstAt: iso(NOW - 2 * HOUR),
        lastAt: iso(NOW - 2 * HOUR),
        alsoIn: [],
      },
    ]);
  });

  it("reads an otlp-span failure from its status or its exception event", () => {
    const exception = (message: string) => ({
      name: "exception",
      timeUnixNano: nanos(NOW - HOUR),
      attributes: {
        "exception.type": "WidgetRpcError",
        "exception.message": message,
        "exception.stacktrace": `WidgetRpcError: ${message}\n${STACK}`,
      },
    });
    const ndjson = [
      otlpSpan({
        name: "rpc.widgets.list",
        endMs: NOW - HOUR,
        status: { code: "2", message: "The widget list is out of date." },
        events: [exception("The widget list is out of date.")],
      }),
      otlpSpan({
        name: "rpc.widgets.paint",
        endMs: NOW - 2 * HOUR,
        status: { code: "0" },
        events: [exception(`No paint left.\n${STACK}`)],
      }),
      otlpSpan({ name: "rpc.widgets.ok", endMs: NOW - HOUR, status: { code: "0" } }),
      otlpSpan({ name: "rpc.widgets.unset", endMs: NOW - HOUR, status: { code: "1" } }),
    ].join("\n");
    expect(
      scanTraceFailures(ndjson, WINDOW).map(({ name, message }) => ({ name, message })),
    ).toEqual([
      { name: "rpc.widgets.list", message: "The widget list is out of date." },
      { name: "rpc.widgets.paint", message: "No paint left." },
    ]);
  });

  it("ignores spans that succeeded or were only interrupted", () => {
    const ndjson = [
      succeeded("widgets.fetch", NOW - HOUR),
      effectSpan({
        name: "widgets.poll",
        endMs: NOW - HOUR,
        exit: { _tag: "Interrupted", cause: `InterruptError: All fibers interrupted\n${STACK}` },
      }),
      failed("widgets.watch", NOW - HOUR, `InterruptError: All fibers interrupted\n${STACK}`),
    ].join("\n");
    expect(scanTraceFailures(ndjson, WINDOW)).toEqual([]);
  });

  it("keeps only failures that ended inside the window", () => {
    const ndjson = [
      failed("widgets.too-old", NOW - 24 * HOUR - 1, "WidgetError: old"),
      failed("widgets.oldest-kept", NOW - 24 * HOUR, "WidgetError: edge"),
      failed("widgets.newest-kept", NOW, "WidgetError: now"),
      failed("widgets.future", NOW + 1, "WidgetError: later"),
    ].join("\n");
    expect(scanTraceFailures(ndjson, WINDOW).map((failure) => failure.name)).toEqual([
      "widgets.newest-kept",
      "widgets.oldest-kept",
    ]);
  });

  it("drops stack lines, trims the message and caps its length", () => {
    const long = `WidgetError: ${"w".repeat(400)}`;
    const ndjson = [
      failed("widgets.stack", NOW - HOUR, `\n   WidgetError: The widget fell over.   \n${STACK}`),
      failed("widgets.long", NOW - 2 * HOUR, `${long}\n${STACK}`),
    ].join("\n");
    const [stack, capped] = scanTraceFailures(ndjson, WINDOW);
    expect(stack?.message).toBe("WidgetError: The widget fell over.");
    expect(capped?.message.length).toBeLessThanOrEqual(300);
    expect(capped?.message.startsWith("WidgetError: www")).toBe(true);
    expect(capped?.message).not.toContain("\n");
  });

  it("counts an error once per trace, under the outermost span it reached", () => {
    const traceId = "f".repeat(32);
    const pairing = "MoveRemoteError: The new server no longer accepts this computer's connection.";
    const ndjson = [
      // Inner spans end first and are written first; the outermost started earliest.
      failed("majordome.moveRemote.issuePairingCredential", NOW - HOUR - 2, pairing, {
        traceId,
        startMs: NOW - HOUR - 50,
      }),
      failed("MajordomeServerMove.issuePairingLink", NOW - HOUR - 1, pairing, {
        traceId,
        startMs: NOW - HOUR - 80,
      }),
      failed("ws.rpc.majordome.serverMove.issuePairingLink", NOW - HOUR, pairing, {
        traceId,
        startMs: NOW - HOUR - 100,
      }),
      failed("ws.rpc.majordome.serverMove.issuePairingLink", NOW - 2 * HOUR, pairing),
    ].join("\n");
    expect(scanTraceFailures(ndjson, WINDOW)).toEqual([
      {
        name: "ws.rpc.majordome.serverMove.issuePairingLink",
        message: pairing,
        count: 2,
        firstAt: iso(NOW - 2 * HOUR),
        lastAt: iso(NOW - HOUR),
        alsoIn: [
          "MajordomeServerMove.issuePairingLink",
          "majordome.moveRemote.issuePairingCredential",
        ],
      },
    ]);
  });

  it("ranks frequent failures first and always keeps the most recent ones", () => {
    const frequent = Array.from({ length: 12 }, (_, index) =>
      failed("widgets.flaky", NOW - 20 * HOUR + index, "WidgetError: flaky"),
    );
    const oneOffs = Array.from({ length: 8 }, (_, index) =>
      failed(`widgets.once-${index}`, NOW - (index + 1) * HOUR, `WidgetError: once ${index}`),
    );
    const twice = [
      failed("widgets.twice", NOW - 22 * HOUR, "WidgetError: twice"),
      failed("widgets.twice", NOW - 23 * HOUR, "WidgetError: twice"),
    ];
    const names = scanTraceFailures([...oneOffs, ...frequent, ...twice].join("\n"), {
      ...WINDOW,
      limit: 7,
    }).map((failure) => failure.name);
    // Five slots for the newest, whatever their count; the rest by count.
    expect(names).toEqual([
      "widgets.flaky",
      "widgets.twice",
      "widgets.once-0",
      "widgets.once-1",
      "widgets.once-2",
      "widgets.once-3",
      "widgets.once-4",
    ]);
  });

  it("skips lines that are not spans", () => {
    const ndjson = [
      "not json at all",
      '{"type":"effect-span","name":"widgets.cut", "endTimeUnixNa',
      "null",
      "[1,2,3]",
      JSON.stringify({ type: "effect-span", name: "widgets.no-time", exit: { _tag: "Failure" } }),
      "",
      failed("widgets.fetch", NOW - HOUR, "WidgetError: kept"),
    ].join("\n");
    expect(scanTraceFailures(ndjson, WINDOW).map((failure) => failure.message)).toEqual([
      "WidgetError: kept",
    ]);
  });

  it("reads nanosecond times past 2^53 exactly", () => {
    // 2026-11-20T11:59:59.999Z in nanoseconds, with a non-zero sub-millisecond tail.
    const endTimeUnixNano = `${BigInt(NOW - 1) * 1_000_000n + 999_999n}`;
    expect(Number(endTimeUnixNano)).toBeGreaterThan(Number.MAX_SAFE_INTEGER);
    const line = JSON.stringify({
      type: "effect-span",
      name: "widgets.precise",
      endTimeUnixNano,
      exit: { _tag: "Failure", cause: "WidgetError: precise" },
    });
    expect(scanTraceFailures(line, WINDOW)[0]?.lastAt).toBe("2026-11-20T11:59:59.999Z");
  });
});

it.layer(NodeServices.layer)("recentTraceFailures", (it) => {
  const writeTrace = (files: Record<string, ReadonlyArray<string>>) =>
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const dir = yield* fileSystem.makeTempDirectoryScoped({ prefix: "majordome-trace-" });
      const traceFilePath = `${dir}/server.trace.ndjson`;
      for (const [suffix, lines] of Object.entries(files)) {
        yield* fileSystem.writeFileString(`${traceFilePath}${suffix}`, `${lines.join("\n")}\n`);
      }
      return traceFilePath;
    });

  it.effect("reads rotated copies, newest first, until one reaches past the window", () =>
    Effect.gen(function* () {
      const traceFilePath = yield* writeTrace({
        "": [failed("widgets.new", NOW - HOUR, "WidgetError: new")],
        ".1": [failed("widgets.older", NOW - 5 * HOUR, "WidgetError: older")],
        ".2": [failed("widgets.oldest", NOW - 30 * HOUR, "WidgetError: oldest")],
        ".3": [failed("widgets.beyond", NOW - 2 * HOUR, "WidgetError: never read")],
      });
      const scan = yield* recentTraceFailures({ traceFilePath, maxFiles: 10, ...WINDOW });
      assert.deepStrictEqual(
        scan.failures.map((failure) => failure.name),
        ["widgets.new", "widgets.older"],
      );
      assert.strictEqual(scan.filesRead, 3);
      assert.strictEqual(scan.complete, true);
      assert.strictEqual(scan.coveredFrom, iso(NOW - 24 * HOUR));
    }).pipe(Effect.scoped),
  );

  it.effect("reads every copy the settings keep, past the fifth", () =>
    Effect.gen(function* () {
      const recentOnly = (label: string) => [succeeded(`widgets.${label}`, NOW - 2 * HOUR)];
      const traceFilePath = yield* writeTrace({
        "": recentOnly("0"),
        ".1": recentOnly("1"),
        ".2": recentOnly("2"),
        ".3": recentOnly("3"),
        ".4": recentOnly("4"),
        ".5": recentOnly("5"),
        ".6": recentOnly("6"),
        ".7": [failed("widgets.seventh", NOW - 3 * HOUR, "WidgetError: deep")],
      });
      const scan = yield* recentTraceFailures({ traceFilePath, maxFiles: 10, ...WINDOW });
      assert.deepStrictEqual(
        scan.failures.map((failure) => failure.name),
        ["widgets.seventh"],
      );
      assert.strictEqual(scan.filesRead, 8);
    }).pipe(Effect.scoped),
  );

  it.effect("says how far back the files reach when they stop short of the window", () =>
    Effect.gen(function* () {
      const traceFilePath = yield* writeTrace({
        "": [succeeded("widgets.fetch", NOW - 6 * HOUR), failed("widgets.new", NOW - HOUR, "x")],
      });
      const scan = yield* recentTraceFailures({ traceFilePath, maxFiles: 10, ...WINDOW });
      assert.strictEqual(scan.complete, false);
      assert.strictEqual(scan.coveredFrom, iso(NOW - 6 * HOUR - 5));
      assert.strictEqual(scan.windowFrom, iso(NOW - 24 * HOUR));
    }).pipe(Effect.scoped),
  );

  it.effect("gives an empty list when there is no trace file", () =>
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const dir = yield* fileSystem.makeTempDirectoryScoped({ prefix: "majordome-trace-" });
      const scan = yield* recentTraceFailures({
        traceFilePath: `${dir}/missing.trace.ndjson`,
        maxFiles: 10,
        ...WINDOW,
      });
      assert.deepStrictEqual(scan.failures, []);
      assert.strictEqual(scan.coveredFrom, null);
      assert.strictEqual(scan.filesRead, 0);
    }).pipe(Effect.scoped),
  );
});
