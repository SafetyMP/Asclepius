# Asclepius implementation

## Source map

| Path | Responsibility |
| --- | --- |
| [Library entry](../../src/index.ts) | Public exports for resource parsing, referral scoring, configuration, errors and safety markers |
| [Referral scoring](../../src/domain/referral-training/transfer.ts) | Independent training cases and matched comparisons |
| [`src/domain/fhir/`](../../src/domain/fhir/) | Shared Zod schemas and inferred types; limited FHIR R4 subset |
| [`src/service/`](../../src/service/) | Validation, search, rules, and intentionally incomplete DDI examples |
| [`src/port/`](../../src/port/) and [`src/adapter/`](../../src/adapter/) | Local reference interfaces and HTTP, storage, auth, and audit implementations |
| [`src/app.ts`](../../src/app.ts) | Local API composition root; not the public demo’s runtime |
| [`tests/`](../../tests/) | Synthetic fixtures and core integration tests; unit tests also live beside source |
| [Core build](../../package.json) and [tests](../../vitest.config.ts) | The `tsup` field bundles both TypeScript entry points with ESM output and declaration files. Vitest mirrors the `@` source alias. |
| [Lean models](../../scripts/formal/) | Patient access and audit chain checks for the teaching core |

## Static browser and deployment

| Path | Responsibility |
| --- | --- |
| [Shift practice](../../web/src/app/shift-practice.tsx) | Three decisions, coaching note, [uncoached referral and supervisor plan](../../web/src/app/mentor.tsx) and [technical replay](../../web/src/app/technical-replay.tsx) |
| [Filing decisions](../../web/src/app/referral-review/shift.tsx) | Request matching, queue outcomes and next owners |
| [Training app](../../web/src/app/referral-training/) and [CLI](../../scripts/referral-transfer.ts) | Independent practice cases and scoring |
| [`web/src/lib/journeys.ts`](../../web/src/lib/journeys.ts) | Journey labels, stages, owners, statuses, and record ordering |
| [`web/src/lib/examples.ts`](../../web/src/lib/examples.ts) | Alex’s nine fictional routine follow-up records |
| [`web/src/lib/referral-examples.ts`](../../web/src/lib/referral-examples.ts) | Maya’s nine fictional referral and handoff records |
| [`web/src/lib/record-context.ts`](../../web/src/lib/record-context.ts) | Plain-language record facts and connections within a journey |
| [`web/src/components/workspace/`](../../web/src/components/workspace/) | Earlier journey components, retained as source |
| [`web/src/app/`](../../web/src/app/) | Referral study, educator worksheet, technical filing trials and shared validation |
| [Filing model](../../web/formal/Filing.lean) | Generates the [browser lookup table](../../web/src/lib/filing.generated.ts) for the shift and technical replay |
| [Browser validator](../../web/src/lib/validation.ts) | Imports the same [validation service](../../src/service/validation/service.ts) that the local API uses |
| [`web/tests/e2e/`](../../web/tests/e2e/) | Browser journey, record, validation, accessibility and decision replay checks |
| [`.github/workflows/`](../../.github/workflows/) | CI, security analysis, and GitHub Pages deployment |
| [`docs/adr/`](../adr/README.md) | Dated architecture decisions with current-scope notes |
| [`docs/assets/`](../assets/README.md) | Current screenshots and preserved historical console captures |

Start with the smallest relevant source set. For a journey change, read its
metadata and records before changing UI behavior; for schema behavior, read the
shared domain schema and validator before editing a browser form.
