# Local FHIR teaching API

**NOT_FOR_CLINICAL_USE. Use synthetic records only.** The [browser exercise](../../web/README.md)
shares the validator with this API and works without a running server.
The local API demonstrates a limited FHIR R4 subset. Its interaction examples
are incomplete and cannot establish treatment safety.

## Run from the repository root

Use Node.js 22 and npm 10.9.2. Building the SQLite binding may require a C++ toolchain.

```bash
npm ci
npm run dev
```

The API listens on port 8787 by default. Use a second terminal at the repository
root to run `npm test` or the full `npm run gate`.

For a full create, update, scope, history and delete exercise, follow
[the patient API walkthrough](../../README.md#try-the-patient-api).
Run the browser version with identity presets or compare it with the local
development issuer using curl. Their memory stores are independent.

## Parse the referral fixtures

After `npm ci` builds the package, run the following from the repository root.
The command uses the [library exports](../../src/index.ts) and needs no server.

```sh
node --input-type=module <<'JS'
import { parseResource } from 'asclepius'
import { readFileSync } from 'node:fs'

for (const name of ['referral-request', 'handoff-task']) {
  const record = parseResource(JSON.parse(readFileSync(`tests/fixtures/${name}.json`, 'utf8')))
  console.log(record.resourceType, record.status, record.focus?.reference ?? record.id)
}
JS
```

Expected output

```text
ServiceRequest active synthetic-referral
Task completed ServiceRequest/synthetic-referral
```

The [task](../../tests/fixtures/handoff-task.json) points to the
[request](../../tests/fixtures/referral-request.json) through its full reference.
Completing the coordination task leaves the request active in these records.

## Trace a validation failure

Run `npm test -- tests/integration/http-validation.test.ts`. The [integration test](../../tests/integration/http-validation.test.ts)
creates a Hono app in memory and calls `POST /Patient/$validate`.
An invalid structure and a valid structure with missing identity information
both produce HTTP 200 responses for that operation. Inspect the returned
`OperationOutcome.issue` entries to distinguish the failures. The same test
also covers the separate create path, which rejects profile violations with HTTP 422.

## HTTP reference

The [Hono app](../../src/adapter/http/app.ts) uses the configured authentication
and audit middleware. The local teaching setup operates on synthetic data only.
Use the linked in-process tests to inspect requests without issuing live tokens or
starting services. The examples do not establish production readiness.

| Route family | Working behavior | Scope and tests |
| --- | --- | --- |
| `POST /auth/token` | A non-production teaching issuer signs a JWT. | Disabled in production mode. [Auth and scope tests](../../tests/integration/http-auth.test.ts) |
| `POST /:type`, `GET`, `PUT`, `DELETE /:type/:id` | Resource creation, reads, versioned writes and soft deletion | [Supported types](../../src/domain/fhir/union.ts) · [Request and header checks](../../tests/integration/http-crud.test.ts) |
| `GET /:type/:id/_history/:vid` and `_history` on instances or types | Version-specific reads and newest-first Bundles | Type history excludes soft-deleted IDs. [History tests](../../tests/integration/http-history.test.ts) |
| `GET /:type`, `POST /:type/_search` | Query strings or form data, typed filters, reference chains and pagination | [Search subset](../../tests/integration/http-search.test.ts) · [Patient scope limits](../../tests/integration/http-patient-binding.test.ts) |
| `POST /:type/$validate` | Return an OperationOutcome without storing the record | Structural checks and three profile rules only. [Validation tests](../../tests/integration/http-validation.test.ts) |
| `POST /cds-services/:id` | Collect example cards for synthetic patient context | All registered rules run regardless of service ID. [Route tests](../../tests/integration/http-cds.test.ts) |
| `POST /MedicationRequest/$check-interactions` | Check active codes against an incomplete sample | No clinical safety conclusions. [Route tests](../../tests/integration/http-ddi.test.ts) |

## Implementation

[The composition root](../../src/app.ts) wires adapters to the service ports.
Services depend on the domain and ports. The domain stays independent of the
adapters. [Zod schemas](../../src/domain/fhir/) define the supported resource types.

| Component | Teaching implementation |
| --- | --- |
| Resource model | Eleven Zod schemas, inferred TypeScript types, datatypes, Bundle, and OperationOutcome |
| Validation | Structural checks and three profile rules; local `$validate` operation |
| Storage | Repository port with versioned in-memory and SQLite adapters |
| Search | Query-plan parser/compiler and executor with a supported subset of FHIR search |
| HTTP | Hono routes for resource operations, history, search, and validation |
| Rule examples | Composable CDS rules and an intentionally incomplete six-interaction DDI knowledge base |
| Authentication | JWT verification and SMART-style scopes; development-only token issuer |
| Audit | Hash-chained append-only log with [Lean-checked sequence and link requirements](../adr/0009-hash-chained-audit.md) shared by the in-memory and SQLite adapters |

The [patient authorization decision](../adr/0015-patient-operation-authorization.md)
explains how the generated rule binds individual requests, CDS Hooks and
medication checks to a patient. See [the architecture decisions](../adr/README.md)
for design tradeoffs and [the source map](source-map.md) for tests and code.
