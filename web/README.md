# Asclepius web — Connected care, explained

A three-message shift for coordinators followed by a fresh case and a supervisor’s training decision. A separate implementation trace carries the selected case and sponsor assumptions.

[Live demo](https://safetymp.github.io/Asclepius/) ·
[Written journey guide](../docs/training/JOURNEYS.md) · [Project scope](../docs/project/PROJECT.md)

**NOT_FOR_CLINICAL_USE. Synthetic data only.** Do not enter real patient data.
The intentionally incomplete DDI examples are not a basis for safety judgments.

## Stack and runtime

The interface retains Next.js 16, React 19, TypeScript, and Tailwind CSS v4.
Next.js exports static HTML and assets to `out/`. The demo does not require an
API server, authentication, or a BFF proxy. Validation reuses the core teaching
schemas and rules in the browser; it does not establish full FHIR conformance,
reference existence, terminology validity, or clinical correctness.

## Local setup

Use Node.js 22, npm 10.9.2, and Python 3. Install root dependencies first because
the web application imports core validation code.

```bash
# From the repository root
npm ci
cd web
npm ci
npm run build
npm run start       # Python static server at http://127.0.0.1:3200
```

For development, `npm run dev` starts Next.js on port 3200. Production preview
uses Python to serve the static export; `next start` is not the deployment path.
The backend’s `npm run dev` command remains available separately at the
repository root for local synthetic experiments on port 8787.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | A three-message shift conversation, prior choices, coaching prompts and filing comparisons |
| `/#lifecycle` | [Patient API sandbox](src/app/patient-api.tsx) with Hono, versioned reads, validation, scoped access and reset |
| `/#implementation` | [Code explorer](src/app/implementation.tsx) with five live computations and seven sets of test expectations |
| `/workspace/` | Selected-case trace, four filing replays and the shared validator with intact and missing-status trials |
| `/referral-training/` | Seven synthetic intake cases and a [scoring rubric](../docs/training/REFERRAL_TRANSFER.md) |
| `/referral-review/` | Side-by-side letter exercise and staff time worksheet |
| `/referral-training/compare/` | Matched group comparisons and coaching decisions |

The coaching note offers an uncoached case, a supervisor plan and replay. The
inline Technical controls change a copy of the message and show the resulting
row from the [generated table](src/lib/filing.generated.ts). Source links
and the supervisor’s SafetyMP case open in new tabs to preserve the shift.

**Try patient API** runs the project’s HTTP handlers in this tab. A fixed
identity replaces token verification. Switch between the filing rule,
sandbox and explorer to keep the synthetic store. Reset or leave Technical
to discard it. Follow [the walkthrough](../README.md#try-the-patient-api)
to compare browser behavior with a separate local server. The sandbox omits
SQLite, JWT issuance, audit writes and external requests.

The [separate tools](../docs/training/README.md) each have a **Back to the shift** link. Former technical bookmarks open the same compact implementation trace. The sitemap lists the shift, technical trace, training exercise and group comparison. In-app navigation retains the current selections in memory. Refresh starts a new practice session unless using the technical evidence permalink, which restores the selected case and trials from its URL fragment. All actions use synthetic data and stay in the browser.

## Verification

```bash
# From repository root
npm run gate

cd web
npx playwright install chromium
npm run verify       # typecheck, static build, smoke browser suite
npm run test:e2e      # complete browser suite against the existing export
```

The browser tests use a Python static server. They exercise the referral decision, technical trials, legacy bookmarks and accessibility; passing tests do not establish clinical validity or
measured user engagement. Review current command output before claiming a pass.

## GitHub Pages

Target: [SafetyMP/Asclepius demo](https://safetymp.github.io/Asclepius/).
The Pages workflow publishes verified builds from `main`. Check its latest deployment status in GitHub Actions.

The [Pages workflow](../.github/workflows/pages.yml) sets
`NEXT_PUBLIC_BASE_PATH=/Asclepius`, validates the root kit, builds the static
site, and runs the browser suite at the actual project subpath. Pull requests
build and test; successful `main` runs upload `out/` and deploy through GitHub
Pages. The repository’s Pages source must be **GitHub Actions**.

To reproduce the project-subpath preview locally:

```bash
# From web/
NEXT_PUBLIC_BASE_PATH=/Asclepius npm run build
mkdir -p .pages-preview/Asclepius
cp -R out/. .pages-preview/Asclepius/
NEXT_PUBLIC_BASE_PATH=/Asclepius PLAYWRIGHT_STATIC_DIR=.pages-preview npm run test:e2e
```

A normal local build omits `NEXT_PUBLIC_BASE_PATH`; rebuild when changing the
base path. Do not commit `out/` or preview output. See
[the asset inventory](../docs/assets/README.md) for current and historical
screenshots.


## Discovery and documentation

The public demo describes the training exercise. The repository README covers the TypeScript core and the separate browser package.
See [discoverability guidance](../docs/project/DISCOVERABILITY.md) for canonical URLs,
search metadata, and machine-readable reading aids. Public metadata describes
an educational application; it must not imply clinical capability or certification.

Journey text and stage ordering live in `src/lib/journeys.ts`; synthetic records
live in `src/lib/examples.ts` and `src/lib/referral-examples.ts`. The
[documentation source map](../docs/development/source-map.md) links these to the shared
validator and tests. Keep the [written walkthrough](../docs/training/JOURNEYS.md) aligned
when changing either case.

Use `npm run screenshots` against a running static preview to capture the referral study and its technical trace. See [the asset guide](../docs/assets/README.md#refresh-current-screenshots)
for review output and Pages-subpath options. Historical console images remain
preserved separately.
