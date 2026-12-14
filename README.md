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
defaults to port 8787 and in-memory storage. [Parse two fixtures without a server](docs/development/teaching-api.md#parse-the-referral-fixtures)
to see how a completed handoff can reference an active request.

## Follow the code

| Start here | What to inspect |
| --- | --- |
| [Library exports](src/index.ts) | [Resource parsing](src/domain/fhir/union.ts) and [referral scoring](src/domain/referral-training/transfer.ts) |
| [API composition](src/app.ts) | The [HTTP adapter](src/adapter/http/app.ts) calls [services](src/service/). [Storage adapters](src/adapter/storage/) implement [repository ports](src/port/repository.ts). |
| [Validation](src/service/validation/service.ts) | Schema checks and profile rules shared with the [browser validator](web/src/lib/validation.ts). See the [HTTP tests](tests/integration/http-validation.test.ts). |
| [Browser shift](web/src/app/shift-practice.tsx) | [Queue decisions](web/src/app/referral-review/shift.tsx) use a [Lean-generated table](web/formal/Filing.lean). [Browser tests](web/tests/e2e/shift-practice.spec.ts) cover all eight decision sequences. |

## Run the web app

After the root install, run `npm ci --prefix web` and `npm run dev --prefix web`
for port 3200. The [web guide](web/README.md) covers Python 3, Chromium and
`npm run verify --prefix web`. Run `npm run docs:check` for local links.

[Documentation](docs/README.md) · [Contribute](.github/CONTRIBUTING.md) ·
[Support](.github/SUPPORT.md) · [Report a vulnerability privately](.github/SECURITY.md) ·
[Apache 2.0](LICENSE) · [Notice](docs/legal/NOTICE.md)
