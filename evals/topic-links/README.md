# Topic links

Checks that an assistant writes a topic's name as its link (`[Berlin](app://topic/berlin)`), which the apps draw as a badge that opens the topic. A case passes when the topics the question is about are linked and none is left in plain words; the control asks about no topic and must link none.

The model gets what a topic's conversation starts with, built from source: `topicOpening` ([`vaultTopics.ts`](../../apps/server/src/majordome/vaultTopics.ts)) and `otherTopicsSection` ([`vaultContext.ts`](../../apps/server/src/majordome/vaultContext.ts)).

## Run

```sh
cd evals
pnpm topic-links --out runs/check --case name-this-topic --samples 1
pnpm topic-links --out runs/full
```

- Models go through the `claude` CLI, signed in to a Claude plan. Default model: `claude-haiku-5-5`. Pass `--model` once per model to change it.
- Flags: `--case <id>` (repeatable), `--samples <n>` (default 3), `--concurrency <n>` (default 3), `--baseline <results.ndjson>` to show an earlier run's pass counts beside this one's.
- A case fails when half or more of its samples fail. `summary.md` lists each failed sample's reasons; `results.ndjson` holds every reply.
- Cost: about 5 cents of plan usage for the three cases at three samples on Haiku.

## Add a case

Add an entry to `cases.ts`: what the user wrote and the checks in `grade.ts` terms. List a title under `neverBare` only when it cannot also be an everyday word in the reply, as a city's name can. `run.test.ts` tests the grader.

On the text before the fix of 2026-11-28 the two topic cases fail on Haiku and the control passes.
