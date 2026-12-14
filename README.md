# Asclepius

Asclepius is a TypeScript teaching implementation of a **FHIR R4 subset**.
It includes eleven Zod resource schemas, a Hono HTTP API, versioned storage
in memory or SQLite, and a referral scoring library. A separate static Next.js
app uses the same validation code and a Lean-generated filing rule.

[**Business demo · Run a simulated referral shift**](https://safetymp.github.io/Asclepius/)
opens a fictional training exercise in the browser. It never calls the local API
or sends a referral. Its staff time estimates are illustrative.

> **NOT_FOR_CLINICAL_USE — NOT FOR CLINICAL USE.** Use synthetic data only.
> The teaching subset cannot establish full FHIR conformance or clinical safety.
> The drug interaction examples are incomplete. Asclepius is neither a certified
> medical device nor HIPAA- or HITRUST-compliant.

## Run the core

Use Node.js 22 and npm 10.9.2. Building the SQLite binding may require a C++ toolchain.

```sh
npm ci
npm run gate
npm run dev
```

The gate checks formatting, lint, types, tests and the build. The local API
defaults to port 8787 and in-memory storage. For protected requests, use the
local teaching issuer at `POST /auth/token` in development and send the
resulting token as a bearer token. The [HTTP reference](docs/development/teaching-api.md#http-reference)
maps routes to supported operations. The [authorization tests](tests/integration/http-auth.test.ts)
show examples of accepted and rejected scopes using synthetic data.

[Parse two fixtures without a server](docs/development/teaching-api.md#parse-the-referral-fixtures)
to see how a completed handoff can reference an active request.

## Architecture

[Library exports](src/index.ts) include schema parsers, referral scoring, configuration,
typed errors and safety markers. [The Node entry point](src/app.ts) builds the
HTTP server separately. It supplies [services](src/service/) with the adapters
that implement their [ports](src/port/). The [web package](web/README.md)
imports shared functions directly. It has no live EHR, pharmacy or API connection.

Use **Technical · Test the filing rule → Explore codebase** in the browser
to change synthetic inputs. The [explorer](web/src/app/implementation.tsx)
computes parsing, validation, search, patient policy and group scores locally.
It labels other examples as test expectations. The [explorer tests](web/tests/e2e/implementation.spec.ts)
exercise every selection and check the source destinations.

### Core and local API

| Function | Implementation | Verification |
| --- | --- | --- |
| Parse FHIR records | [Eleven Zod schemas](src/domain/fhir/union.ts), [primitives and data types](src/domain/fhir/index.ts), [Bundles](src/domain/fhir/bundle.ts) and [OperationOutcome](src/domain/fhir/operation-outcome.ts) | [Domain tests](src/domain/fhir/domain.test.ts) · [Referral fixtures](src/domain/fhir/resources/referral.test.ts) |
| Validate a record | [Structural validation](src/service/validation/service.ts) precedes [three profile rules](src/service/validation/rules/index.ts) for patient identity, observation coding and medication choice. [Browser entry](web/src/lib/validation.ts) | [Service tests](src/service/validation/service.test.ts) · [HTTP `$validate`](tests/integration/http-validation.test.ts) |
| Create, read, update and delete | [Hono routes](src/adapter/http/routes.ts), [headers](src/adapter/http/headers.ts), [versioned handlers](src/adapter/http/handlers.ts) and [typed errors](src/errors/index.ts) | [CRUD and errors](tests/integration/http-crud.test.ts) · [History](tests/integration/http-history.test.ts) |
| Store versions | [Repository contract](src/port/repository.ts) with [memory](src/adapter/storage/memory/in-memory-repository.ts) and [SQLite](src/adapter/storage/sqlite/sqlite-repository.ts) adapters. Soft deletion preserves instance history. | [Shared contract](tests/integration/repository-contract.ts) · [Reopen SQLite](src/adapter/storage/sqlite/sqlite-repository.test.ts) |
| Search | [Parser](src/service/search/parser.ts), [typed plan](src/service/search/plan.ts) and [executor](src/service/search/executor.ts) handle a subset of filters, chains, sorting and pagination. | [GET and form POST](tests/integration/http-search.test.ts) · [Parser properties](src/service/search/parser.property.test.ts) |
| Authorize | [JWT verification](src/adapter/auth/jwt-verifier.ts), [development issuer](src/adapter/auth/jwt-issuer.ts) and [scope policy](src/service/auth/policy.ts). Patient binding covers selected operations and Patient searches only. | [HTTP auth](tests/integration/http-auth.test.ts) · [Patient binding](tests/integration/http-patient-binding.test.ts) |
| Record activity | [Pino logging](src/logger/index.ts) is separate from [HTTP audit](src/adapter/http/middleware/audit.ts). [Chain verification](src/port/audit.ts) checks position, predecessor and digest. Detecting a removed suffix needs an external checkpoint. | [Audit middleware](tests/integration/http-audit.test.ts) · [Sequence regression](tests/integration/audit-sequence.test.ts) |
| Inspect rule examples | [CDS Hooks](src/adapter/http/routes/cds.ts) evaluates [three registered rules](src/service/cds/rules/index.ts). A [separate endpoint](src/adapter/http/routes/ddi.ts) checks active codes against [six illustrative pairs](src/service/ddi/knowledge-base.ts). An empty result cannot establish safety. | [CDS tests](tests/integration/http-cds.test.ts) · [Interaction tests](tests/integration/http-ddi.test.ts) |

[Configuration](src/config/index.ts) reads environment variables. Use
`STORAGE=sqlite` and `SQLITE_PATH` for persistent local exercises. Production
mode requires `JWT_SECRET` and disables the development issuer. Keep the service
local and use synthetic data only.

### Training and browser tools

Open [More training tools](web/src/components/layout/training-tools.tsx) below any
exercise to launch another in a separate tab. [Navigation tests](web/tests/e2e/training-tools.spec.ts)
check all five destinations and confirm that the original shift stays intact.
The exercises are usable today. Time estimates and group attempts are illustrative.
Whether practice changes performance on fresh cases still needs a supervised study.


| Function | Implementation | Verification |
| --- | --- | --- |
| Reconcile a referral | [Three-message shift](web/src/app/shift-practice.tsx), [filing rule](web/src/app/referral-review/shift.tsx), [fresh case and training budget](web/src/app/mentor.tsx) | [All eight filing sequences](web/tests/e2e/shift-practice.spec.ts) |
| Inspect evidence | [Two-letter review](web/src/app/referral-review/referral-review-case.tsx), [worksheet](web/src/app/referral-review/educator-worksheet.tsx) and [validator with restorable trials](web/src/app/workspace/evidence.tsx) | [Evidence permalink](web/tests/e2e/referral-review.spec.ts) · [Legacy routes](web/tests/e2e/referral.spec.ts) |
| Score seven packets | [Browser exercise](web/src/app/referral-training/transfer-exercise.tsx) and [local CLI](scripts/referral-transfer.ts) share the [rubric](src/domain/referral-training/transfer.ts) for disposition, ownership and evidence. | [Browser](web/tests/e2e/referral-training.spec.ts) · [CLI](src/domain/referral-training/cli.test.ts) |
| Compare groups | [Educator view](web/src/app/referral-training/compare/comparison.tsx) scores only packets answered by everyone. A missing opportunity leaves an error rate unknown. | [Scorer](src/domain/referral-training/comparison.test.ts) · [Coaching choices](web/tests/e2e/educator-comparison.spec.ts) |
| Publish the static site | [Next.js export](web/next.config.ts) and [Pages workflow](.github/workflows/pages.yml). The [older API client](web/src/lib/api.ts) is disconnected from these routes. | [Discovery and metadata](web/tests/e2e/discovery.spec.ts) · [Keyboard and accessibility](web/tests/e2e/smoke.spec.ts) |

## Run and verify the web app

After the root install, use Python 3 and Chromium for the static preview tests.

```sh
npm ci --prefix web
cd web
npx playwright install chromium
npm run verify
npm run test:e2e
npm run dev
```

The development server uses port 3200. The [web guide](web/README.md)
covers the Pages subpath. The training examples use fictional attempts and
public answers. They cannot certify a learner or measure training effectiveness.

## Use the scoring library and CLI

With Node 22.23 or later, compare the example groups without preparing files.

```sh
npm run referral -- --help
npm run --silent referral -- --example missing
```

The same comparison is available from the built package. Try `same`, `missing`
or `unequal`. In the missing example, only six packets are shared. Neither
group has an opportunity to miss a report on those six.

```js
import { comparisonExample, compareReferralGroups, scoreReferralFile } from 'asclepius'

const { guide, walkthrough } = comparisonExample('missing')
const report = compareReferralGroups(guide, walkthrough)
console.log(report.coverage, report.sharedPackets) // partial 6
console.log(scoreReferralFile(guide[0]).totals.unsupportedReceipts) // 1
```

For your own synthetic attempts, use the exported `ReferralSelection` type
and `dispositions`, `owners` and `evidenceTypes` choice maps. The
[input contract](docs/training/REFERRAL_TRANSFER.md) documents `--score`
and `--compare … --against …`, including version and file size checks.

## Additional checks

From the repository root, use `npm test -- tests/integration/http-validation.test.ts`
for a focused check, `npm run test:coverage` for coverage and `npm run docs:check`
for local links. [CI](.github/workflows/ci.yml) runs the core gate on Node 22, 24 and 26.

- **Lean** · With Elan installed, run [the patient check](scripts/check-patient-access.sh)
  and [the audit check](scripts/check-audit-chain.sh). Follow the [filing rule check](docs/adr/0014-referral-filing-rule.md)
  to compare the generated table with the browser copy. These checks cover the
  specified decisions. Fixture accuracy and actual delivery remain outside their scope.
- **Repository health** · [Verification helper](scripts/verify.sh) and [optional Scorecard report](scripts/oss-scorecard.sh)
  cover local engineering checks. See the [source map](docs/development/source-map.md)
  and [architecture records](docs/adr/README.md) for design limits.

[Documentation](docs/README.md) · [Contribute](.github/CONTRIBUTING.md) ·
[Support](.github/SUPPORT.md) · [Report a vulnerability privately](.github/SECURITY.md) ·
[Apache 2.0](LICENSE) · [Notice](docs/legal/NOTICE.md)
