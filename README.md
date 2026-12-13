# Asclepius — Connected care, explained

[![CI](https://github.com/SafetyMP/Asclepius/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/SafetyMP/Asclepius/actions/workflows/ci.yml)
[![CodeQL](https://github.com/SafetyMP/Asclepius/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/SafetyMP/Asclepius/actions/workflows/codeql.yml)
[![License: Apache-2.0](https://img.shields.io/github/license/SafetyMP/Asclepius)](LICENSE)

**Should the next shift call Cedar for a report?** You coordinate referrals at
Willow Teaching Clinic. Two letters from Cedar name Maya Chen, who has been
referred there twice. Filing the wrong letter could take an unanswered request
off the list. Missing a reply means both clinics spend time chasing it.

In this browser exercise, compare each letter with Willow’s November 13 request.
Decide whether to record receipt or keep tracking the report, then see who
inherits the follow-up. Educators can use seven fresh cases to check whether
trainees can make the same distinction on their own.

**[Work Maya’s referral](https://safetymp.github.io/Asclepius/)** ·
[Practice on seven new cases](https://safetymp.github.io/Asclepius/referral-training/) ·
[Compare two training groups](https://safetymp.github.io/Asclepius/referral-training/compare/) ·
[Run locally](#run-the-browser-demo-locally) · [Documentation](docs/README.md)

> **NOT_FOR_CLINICAL_USE — NOT FOR CLINICAL USE.** Use fictional data only.
> The exercise never sends a referral or changes a patient record. A completed
> handoff or a filed report does not establish that care occurred.

![Maya’s referral handoff between Willow and Cedar](docs/assets/referral-study.jpg)

## Work through the case

1. **Coordinator.** Compare each letter’s request identifier with the open referral.
   Choose whether to mark a report received. Check the next shift’s queue and owner.
2. **Educator.** Try the [transfer exercise](docs/REFERRAL_TRANSFER.md) after the
   walkthrough. Use the shared browser and CLI rubric to review filing, evidence
   and ownership errors. Two groups can both score 12 of 14 while one
   group files too early and the other overlooks reports. [Compare choices
   files offline](docs/REFERRAL_TRANSFER.md#compare-two-groups) to inspect
   only the packets everyone answered. The public cases are for practice only.
3. **Interface analyst.** Open the [technical trace](https://safetymp.github.io/Asclepius/workspace/)
   to replay a filing decision and compare a valid fixture with a copy missing a
   required status. See the [written journeys](docs/JOURNEYS.md) for the records.

## Run the browser demo locally

The public exercise needs no account, token or API server. For local work, use
Node.js 22, npm 10.9.2 and Python 3. A C++ toolchain may be needed for SQLite.
Run these commands from the repository root.

```bash
npm ci
npm ci --prefix web
npm run build --prefix web
npm run start --prefix web
```

Open [the static preview](http://127.0.0.1:3200). For development, use
`npm run dev --prefix web` instead. See the [web guide](web/README.md) for
routes, deployment and the full browser suite.

## Follow a referral through the code

| Question | Start here |
| --- | --- |
| Which request does the letter reference? | [Referral records](web/src/lib/referral-examples.ts) and [filing logic](web/src/app/referral-review/shift.tsx) |
| What changes in the next shift’s queue? | [Lean receipt rule](web/formal/Filing.lean), [generated table design](docs/adr/0014-referral-filing-rule.md) and [browser tests](web/tests/e2e/referral-review.spec.ts) |
| Does the teaching record pass the supported checks? | [Evidence view](web/src/app/workspace/evidence.tsx), [browser binding](web/src/lib/validation.ts) and [shared validator](src/service/validation/service.ts) |

## The local teaching kit

The separate [TypeScript teaching API](docs/teaching-api.md) demonstrates FHIR
resources, search, storage, validation, authorization and audit logging.
After installing root dependencies, run `npm run dev` at the repository root
for the API on port 8787. Its checks cover a subset of FHIR R4.

## Verification and deployment

| From the repository root | What to expect |
| --- | --- |
| `npm run docs:check` | Local Markdown destinations |
| `npm run gate` | Core formatting, lint, types, tests and build |
| `cd web && npx playwright install chromium && npm run verify` | Web types, static build, browser smoke and accessibility checks |

The [Pages workflow](.github/workflows/pages.yml) tests the export under
`/Asclepius/` before publishing from `main`. The [asset inventory](docs/assets/README.md)
separates current images from historical captures.

## Regulatory disclaimer

Asclepius is an educational reference. It is **not** a certified medical device,
**not** HIPAA- or HITRUST-compliant, and carries no warranty of fitness for any
clinical purpose. The DDI knowledge base is intentionally incomplete; missing
interaction data is a patient-safety hazard. Do not use this software to store
real patient data or make clinical decisions.

## Contributing and license

Read [CONTRIBUTING.md](CONTRIBUTING.md), [AGENTS.md](AGENTS.md), and
[SECURITY.md](SECURITY.md). Do not report vulnerabilities in public issues.
See the [project scope](docs/PROJECT.md) before proposing an extension.

Licensed under the [Apache License, Version 2.0](LICENSE). See
[NOTICE.md](NOTICE.md). Provided on an “AS IS” basis, without warranties or
conditions of any kind.
