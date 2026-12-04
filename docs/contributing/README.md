# Working on Majordome

The map for anyone, person or agent, changing this repository.

| You want to                            | Read                                                                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Know the rules that are Majordome's    | [Principles](../principles/README.md)                                                                                  |
| Know the engineering rules             | [T3 Code's guide](./t3-code-guide.md): surfaces to cover, taste, what never to do on this machine                      |
| Set up and run it                      | [Development runbook](../operations/00_development.md)                                                                 |
| Try a change in a throwaway copy       | [Control](./control.md): `vp run control up`, `ask`, `request`, `health`                                               |
| Check a change before pushing          | [Verifying](./t3-code-guide.md#verifying)                                                                              |
| Write or review a test                 | [Testing](../internals/15_testing.md), [Majordome's scenarios](../operations/majordome-scenarios.md)                   |
| Reuse what exists before building      | [What already exists](./primitives.md): each building block with its code, guide and decision                          |
| Find where code lives                  | [Where code lives](./t3-code-guide.md#where-code-lives), then the [internals](../README.md#internals-in-reading-order) |
| Know why something is the way it is    | [Decisions](../decisions/README.md)                                                                                    |
| Write a decision down                  | [The template](../decisions/0000-template.md)                                                                          |
| Change text a model reads              | [Evals](../../evals/README.md)                                                                                         |
| Report something that wasted your time | [Friction log](./friction-log.md)                                                                                      |
| Release                                | [Ship it yourself](../principles/ship-it-yourself.md), [release runbook](../operations/03_release.md)                  |
| Merge upstream T3 Code                 | Merge, never rebase. Apply upstream's changes to its `AGENTS.md` in [T3 Code's guide](./t3-code-guide.md)              |

The root [CONTRIBUTING.md](../../CONTRIBUTING.md) is something else: T3 Code's policy for pull requests
from outside, kept for upstream merges.
