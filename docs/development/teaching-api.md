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
