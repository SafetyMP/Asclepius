'use client';

import { useState } from 'react';
import { parseResource } from '@/domain/fhir';
import { compareReferralGroups, comparisonExample } from '@/domain/referral-training/transfer';
import { parseScopes } from '@/port/auth';
import type { StoredResource } from '@/port/repository';
import { can } from '@/service/auth/policy';
import { search } from '@/service/search';
import { examples } from '@/lib/examples';
import { referralExamples } from '@/lib/referral-examples';
import { teachingValidator } from '@/lib/validation';
import { CodeSource } from './code-source';
import s from './implementation.module.css';

type Links = Record<string, string>;
type Area = {
  id: string;
  title: string;
  summary: string;
  cases: Record<string, () => string>;
  sources: Links;
  tests: Links;
  limit: string;
  live?: boolean;
};

const records = [...referralExamples, ...examples];
const patients: StoredResource[] = records
  .filter((entry) => entry.type === 'Patient')
  .map(({ resource }) => {
    const value = parseResource(resource);
    if (!value.id) throw new Error('Synthetic search fixtures need IDs.');
    return {
      ...value,
      id: value.id,
      meta: { versionId: '1', lastUpdated: '2026-11-13T10:00:00Z' },
    };
  });

function patientSearch(query: string) {
  return () => {
    const result = search('Patient', query, {
      list: (type) => patients.filter((row) => row.resourceType === type),
      read: (type, id) => {
        const match = patients.find((row) => row.resourceType === type && row.id === id);
        if (!match) throw new Error('Unknown fixture');
        return match;
      },
    });
    return (
      result.resources.map((r) => r.id).join(', ') +
      ' · ' +
      result.resources.length +
      ' shown of ' +
      result.total +
      ' matches'
    );
  };
}

function validate(type: string, changes: Record<string, unknown> = {}) {
  return () => {
    const fixture = records.find((entry) => entry.type === type);
    if (!fixture) throw new Error('Missing validation fixture');
    const check = teachingValidator.validate({ ...fixture.resource, ...changes });
    return (
      check.resourceType +
      ' · ' +
      (check.issue.map((issue) => issue.diagnostics).join(' / ') || 'No issues')
    );
  };
}

function checkPatient(id: string, action: 'read' | 'write') {
  return () => {
    const ctx = {
      sub: 'exercise',
      role: 'learner',
      scopes: parseScopes('patient/Patient.read'),
      patientId: 'referral-maya',
    };
    const allowed = can(ctx, 'Patient', action, id);
    return `can() = ${allowed} · ${action} Patient/${id} · patient/Patient.read bound to referral-maya`;
  };
}

function scoreCohorts(key: 'same' | 'missing' | 'unequal') {
  return () => {
    const files = comparisonExample(key);
    const { sharedPackets, totalPackets, guide, walkthrough } = compareReferralGroups(
      files.guide,
      files.walkthrough,
    );
    return (
      sharedPackets +
      '/' +
      totalPackets +
      ' shared packets · Guide filed early ' +
      guide.unsupportedReceipts +
      '/' +
      guide.nonReportOpportunities +
      ' times. ' +
      (walkthrough.reportOpportunities
        ? 'Walkthrough missed ' +
          walkthrough.missedReceipts +
          '/' +
          walkthrough.reportOpportunities +
          ' new reports.'
        : 'No shared report opportunity. The miss rate is unknown.')
    );
  };
}

const areas: Area[] = [
  {
    id: 'records',
    title: 'Library and FHIR schemas',
    live: true,
    summary:
      'parseResource selects one of eleven Zod schemas by resourceType. Inspect all 18 fictional records from Maya’s referral and Alex’s routine visit.',
    cases: Object.fromEntries(
      records.map(({ type, resource, description }) => [
        type + '/' + String(resource.id),
        () => {
          const parsed = parseResource(resource);
          return (
            parsed.resourceType +
            '/' +
            parsed.id +
            ' · ' +
            ('status' in parsed ? parsed.status + ' · ' : '') +
            description
          );
        },
      ]),
    ),
    sources: {
      'Library exports': 'src/index.ts',
      'Schema registry': 'src/domain/fhir/union.ts',
      'Types and primitives': 'src/domain/fhir/index.ts',
      'Maya fixtures': 'web/src/lib/referral-examples.ts',
      'Alex fixtures': 'web/src/lib/examples.ts',
    },
    tests: {
      'Domain parsing': 'src/domain/fhir/domain.test.ts',
      'Task and request': 'src/domain/fhir/resources/referral.test.ts',
    },
    limit:
      'Unknown fields may be stripped. Structural parsing cannot verify references, terminology or care delivery.',
  },
  {
    id: 'validation',
    title: 'Validation and OperationOutcome',
    live: true,
    summary:
      'The same validator runs in the browser and local API. Failed structure stops the check. Valid structures proceed to identity, coding and medication choice rules.',
    cases: {
      'ServiceRequest · authored': validate('ServiceRequest'),
      'ServiceRequest · missing status': validate('ServiceRequest', { status: undefined }),
      'Patient · no name or identifier': validate('Patient', {
        name: undefined,
        identifier: undefined,
      }),
      'Observation · missing coding system': validate('Observation', {
        code: { coding: [{ code: 'example' }] },
      }),
      'MedicationRequest · missing choice': validate('MedicationRequest', {
        medicationCodeableConcept: undefined,
        medicationReference: undefined,
      }),
    },
    sources: {
      'Browser entry': 'web/src/lib/validation.ts',
      Validator: 'src/service/validation/service.ts',
      'Profile rules': 'src/service/validation/rules/index.ts',
      'HTTP $validate': 'src/adapter/http/routes/validation.ts',
    },
    tests: {
      'Validation phases': 'src/service/validation/service.test.ts',
      'HTTP outcomes': 'tests/integration/http-validation.test.ts',
    },
    limit:
      'POST /:type/$validate can return HTTP 200 with issues. A create request with a profile error returns 422. This check stores nothing.',
  },
  {
    id: 'search',
    title: 'Search and pagination',
    live: true,
    summary:
      'The core search service parses a query, compiles typed filters and executes them against a read-only list of two synthetic Patient records. Compare page size with the total.',
    cases: {
      'family=Chen': patientSearch('family=Chen'),
      'family=Chen,Morgan': patientSearch('family=Chen,Morgan'),
      '_sort=birthdate&_count=1': patientSearch('_sort=birthdate&_count=1'),
      '_sort=birthdate&_count=1&_page=2': patientSearch('_sort=birthdate&_count=1&_page=2'),
    },
    sources: {
      'Search service': 'src/service/search/index.ts',
      Parameters: 'src/service/search/params.ts',
      Plan: 'src/service/search/plan.ts',
      Executor: 'src/service/search/executor.ts',
    },
    tests: {
      'GET, POST and chains': 'tests/integration/http-search.test.ts',
      'Parser properties': 'src/service/search/parser.property.test.ts',
    },
    limit:
      'The server supports GET and form POST /:type/_search, reference chains and a subset of modifiers. This example runs the search function only, without HTTP or a database.',
  },
  {
    id: 'policy',
    title: 'JWT, scopes and patient binding',
    live: true,
    summary:
      'Evaluate the pure policy with a fixed Patient read scope. The local server verifies JWTs before checking scopes. Its token issuer is available only in development.',
    cases: {
      'Read · bound patient': checkPatient('referral-maya', 'read'),
      'Read · different patient': checkPatient('demo-alex', 'read'),
      'Write · bound patient': checkPatient('referral-maya', 'write'),
    },
    sources: {
      'Scope parser': 'src/port/auth.ts',
      'JWT verifier': 'src/adapter/auth/jwt-verifier.ts',
      Policy: 'src/service/auth/policy.ts',
      'Lean decision': 'scripts/formal/PatientAccess.lean',
    },
    tests: {
      'JWT and scopes': 'tests/integration/http-auth.test.ts',
      'Bound IDs and searches': 'tests/integration/http-patient-binding.test.ts',
    },
    limit:
      'This fixture issues no token. Binding covers targeted Patient operations, Patient search candidates and patient-specific rule calls. Other resource types lack a general compartment filter.',
  },
  {
    id: 'cohorts',
    title: 'Matched training groups',
    live: true,
    summary:
      'compareReferralGroups scores only packets answered by everyone. Early filing and missed reports have different denominators. Change coverage or add an attempt.',
    cases: {
      'Same overall score': scoreCohorts('same'),
      'Missing report packet': scoreCohorts('missing'),
      'Extra walkthrough attempt': scoreCohorts('unequal'),
    },
    sources: {
      'Shared scorer': 'src/domain/referral-training/transfer.ts',
      'Educator comparison': 'web/src/app/referral-training/compare/comparison.tsx',
    },
    tests: {
      'Coverage and counts': 'src/domain/referral-training/comparison.test.ts',
      'Coaching choices': 'web/tests/e2e/educator-comparison.spec.ts',
    },
    limit:
      'Constructed attempts illustrate scoring behavior. They provide no evidence of training effectiveness.',
  },
  {
    id: 'api',
    title: 'Hono routes and HTTP errors',
    summary:
      'src/app.ts injects adapters into createHttpApp. Resource handlers use typed errors, FHIR headers and OperationOutcome responses. Inspect expected behavior from the HTTP tests.',
    cases: {
      'POST · valid resource': () => '201 with Location, ETag and server-stamped version metadata.',
      'PUT · new ID': () =>
        '201 on create. Updating an existing ID returns 200 and increments the version.',
      'DELETE · then read': () => '204 on delete. A subsequent GET returns 404.',
      'POST · wrong media type': () =>
        '415 for an unsupported Content-Type. A mismatched URL and body type instead returns 400.',
    },
    sources: {
      Composition: 'src/app.ts',
      'HTTP factory': 'src/adapter/http/app.ts',
      Routes: 'src/adapter/http/routes.ts',
      Handlers: 'src/adapter/http/handlers.ts',
      'Error types': 'src/errors/index.ts',
    },
    tests: {
      'CRUD and errors': 'tests/integration/http-crud.test.ts',
      Headers: 'src/adapter/http/headers.test.ts',
    },
    limit:
      'Choose Try patient API to execute the Hono routes in memory with a fictional identity. No live server or clinical system is connected.',
  },
  {
    id: 'storage',
    title: 'Storage and version history',
    summary:
      'ResourceRepository defines a common contract for in-memory and SQLite adapters. API history uses newest-first Bundles and supports version-specific reads.',
    cases: {
      'Memory · update twice': () =>
        'Each update creates a new immutable version. A version-specific GET /:type/:id/_history/1 still reads the first.',
      'SQLite · close and reopen': () =>
        'The stored resource survives reopening the same database. STORAGE=sqlite selects this adapter locally.',
      'Soft delete · compare histories': () =>
        'Instance history retains versions. Type history only aggregates current resources and excludes soft-deleted IDs.',
    },
    sources: {
      'Repository port': 'src/port/repository.ts',
      Memory: 'src/adapter/storage/memory/in-memory-repository.ts',
      SQLite: 'src/adapter/storage/sqlite/sqlite-repository.ts',
      Bundles: 'src/domain/fhir/bundle.ts',
    },
    tests: {
      'Adapter contract': 'tests/integration/repository-contract.ts',
      Persistence: 'src/adapter/storage/sqlite/sqlite-repository.test.ts',
      'HTTP history': 'tests/integration/http-history.test.ts',
    },
    limit:
      'Default memory storage lasts only for the process. Changing this selector starts no database and writes no record.',
  },
  {
    id: 'audit',
    title: 'Audit chain and logging',
    summary:
      'HTTP middleware records request metadata in memory or SQLite. verifyChain checks position, previous hash and recomputed SHA-256 digest. Pino handles separate operational logging.',
    cases: {
      'Mismatched sequence': () =>
        'Both adapters reject an out-of-position row even if its link and digest are valid.',
      'Insufficient scope': () => 'The audit middleware records the rejected HTTP 403 request.',
      'Logger throws': () =>
        'The middleware preserves the response. Successful delivery of a response cannot establish a complete audit trail.',
    },
    sources: {
      'Audit middleware': 'src/adapter/http/middleware/audit.ts',
      verifyChain: 'src/port/audit.ts',
      'Lean model': 'scripts/formal/AuditChain.lean',
      'SQLite audit': 'src/adapter/audit/sqlite/sqlite-audit-logger.ts',
      'Pino settings': 'src/logger/index.ts',
    },
    tests: {
      'Sequence regression': 'tests/integration/audit-sequence.test.ts',
      'HTTP audit': 'tests/integration/http-audit.test.ts',
    },
    limit:
      'Chain consistency cannot detect a removed suffix without an external checkpoint. The sample provides no compliance guarantee.',
  },
  {
    id: 'rules',
    title: 'CDS Hooks and interaction examples',
    summary:
      'The local CDS service builds a synthetic patient context, then collects cards from three sample rules. A separate checker matches unique pairs of active medication codes against six examples.',
    cases: {
      'CDS · missing context': () =>
        'POST /cds-services/:id returns 400 when context.patientId is missing. The service ID does not filter the registered rules.',
      'Interaction check · missing ID': () =>
        'POST /MedicationRequest/$check-interactions returns 400 without patientId.',
      'Interaction check · no match': () =>
        'An empty interactions array means no example matched. It cannot establish safety.',
    },
    sources: {
      'CDS context': 'src/service/cds/context.ts',
      'Rule registry': 'src/service/cds/rules/index.ts',
      Cards: 'src/service/cds/service.ts',
      'Pair matching': 'src/service/ddi/checker.ts',
      'Sample data': 'src/service/ddi/knowledge-base.ts',
    },
    tests: {
      'CDS route': 'tests/integration/http-cds.test.ts',
      'Interaction route': 'tests/integration/http-ddi.test.ts',
    },
    limit:
      'Incomplete, synthetic teaching examples only. No prescribing guidance, live terminology service or clinical decision support.',
  },
  {
    id: 'training',
    title: 'Shift, evidence and practice tools',
    summary:
      'Separate browser exercises share fictional records. The main shift records first choices. The letter inspector and seven-packet exercise have independent state.',
    cases: {
      'Shift · coaching': () =>
        'Three checkpoints preserve the initial answers. Retrying Nora’s two letters retains the first score and proposed mentor budget.',
      'Inspector · saved case': () =>
        'The letter comparison carries the selected report, decision and staff time assumptions into the evidence view. Its fragment restores the saved trials.',
      'Practice · independent scoring': () =>
        'Seven cases score disposition, next owner and evidence independently. Missing answers remain unobserved.',
    },
    sources: {
      Shift: 'web/src/app/shift-practice.tsx',
      'Supervisor plan': 'web/src/app/mentor.tsx',
      'Letter review': 'web/src/app/referral-review/referral-review-case.tsx',
      Evidence: 'web/src/app/workspace/evidence.tsx',
      Practice: 'web/src/app/referral-training/transfer-exercise.tsx',
    },
    tests: {
      'Shift and supervisor': 'web/tests/e2e/shift-practice.spec.ts',
      Permalink: 'web/tests/e2e/referral-review.spec.ts',
      'Seven packets': 'web/tests/e2e/referral-training.spec.ts',
    },
    limit:
      'These describe separate exercises. No progress transfers between them. The public answer key rules out certification.',
  },
  {
    id: 'cli',
    title: 'Offline scoring CLI',
    summary:
      'The Node CLI shares the browser rubric. It reads versioned local JSON responses and writes JSON to standard output. Choose a mode to inspect its contract.',
    cases: {
      'Help and sample groups': () =>
        'npm run referral -- --help lists the commands. Use --example missing to compute a comparison with just six shared packets and no shared report opportunity.',
      'List packets': () =>
        'With no arguments the CLI returns the exercise version, seven packets and allowable choices without target fields.',
      '--score': () =>
        'One answer file is rescored. Unknown, duplicate or malformed rows are rejected.',
      '--compare … --against …': () =>
        'Compare 1–50 files per group. Each file is limited to 16,000 bytes. Reusing a file reference in one run fails.',
    },
    sources: {
      CLI: 'scripts/referral-transfer.ts',
      Rubric: 'src/domain/referral-training/transfer.ts',
      'File format': 'docs/training/REFERRAL_TRANSFER.md',
    },
    tests: {
      'CLI input checks': 'src/domain/referral-training/cli.test.ts',
      Scoring: 'src/domain/referral-training/transfer.test.ts',
    },
    limit:
      'No files are read by this preview. Separate copies of the same attempt cannot establish independent learners.',
  },
  {
    id: 'delivery',
    title: 'Configuration and static delivery',
    summary:
      'Node configuration selects local storage and authentication settings. Next.js separately exports a static site. Its metadata, sitemap and legacy bookmarks have browser checks.',
    cases: {
      'Local API': () =>
        'npm run dev starts the local API on port 8787 by default. Production mode requires JWT_SECRET and omits the development issuer.',
      'GitHub Pages': () =>
        'The Pages workflow checks the generated rule, builds web/out and runs browser tests under /Asclepius before deployment from main.',
      'Earlier bookmarks': () =>
        'Older technical routes open the evidence inspector. The retained /api client is not connected to the exported app.',
    },
    sources: {
      Environment: 'src/config/index.ts',
      'Web export': 'web/next.config.ts',
      'Pages workflow': '.github/workflows/pages.yml',
      Metadata: 'web/src/lib/site-metadata.ts',
      'Legacy client': 'web/src/lib/api.ts',
    },
    tests: {
      'Discovery checks': 'web/tests/e2e/discovery.spec.ts',
      'Saved URLs': 'web/tests/e2e/referral.spec.ts',
    },
    limit:
      'These are build and routing contracts. No server, deployment or external integration is started here.',
  },
];

export default function Implementation() {
  const [area, setArea] = useState('records');
  const [sample, setSample] = useState('');
  const selected = areas.find((item) => item.id === area) ?? areas[0];
  const first = Object.keys(selected.cases)[0];
  const current = sample || first;
  return (
    <section className={s.explorer} aria-label="Implementation explorer">
      <p>
        Explore the TypeScript library, local API and training app. Live checks use fixed fictional
        data. Other examples describe test expectations.
      </p>
      <label>
        Component
        <select
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            setSample('');
          }}
        >
          {areas.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <p>{selected.summary}</p>
      <div className={s.probe}>
        <label>
          {selected.live ? 'Browser input' : 'Test scenario'}
          <select value={current} onChange={(e) => setSample(e.target.value)}>
            {Object.keys(selected.cases).map((key) => (
              <option key={key}>{key}</option>
            ))}
          </select>
        </label>
        <div role="status">
          <strong>
            {selected.live ? 'Computed in this browser' : 'Expected behavior · example only'}
          </strong>
          <p>{selected.cases[current]()}</p>
        </div>
      </div>
      <p>{selected.limit}</p>
      <h3>
        Inspect on GitHub <span>Opens in a new tab</span>
      </h3>
      <dl>
        {(
          [
            ['Source', selected.sources],
            ['Tests', selected.tests],
          ] as const
        ).map(([label, links]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {Object.entries(links).map(([name, path]) => (
                <CodeSource key={path} path={path}>
                  {name}
                </CodeSource>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
