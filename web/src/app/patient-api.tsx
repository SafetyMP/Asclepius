'use client';

import { useState } from 'react';
import { createHttpApp } from '@/adapter/http/app';
import { InMemoryResourceRepository } from '@/adapter/storage/memory/in-memory-repository';
import type { Bundle, OperationOutcome, Patient } from '@/domain/fhir';
import { UnauthorizedError } from '@/errors';
import { parseScopes } from '@/port/auth';
import { can } from '@/service/auth/policy';
import { search } from '@/service/search';
import { teachingValidator } from '@/lib/validation';
import { CodeSource } from './code-source';
import s from './patient-api.module.css';

const recordId = 'practice-7';
const route = '/Patient/' + recordId;
const profiles = {
  editor: { label: 'Coordinator · read and write', scope: 'user/Patient.read user/Patient.write' },
  reader: { label: 'Patient · own record', scope: 'patient/Patient.read', patientId: recordId },
  other: { label: 'Patient · another ID', scope: 'patient/Patient.read', patientId: 'practice-8' },
  guest: { label: 'No identity', scope: '' },
};
type Profile = keyof typeof profiles;
const names = { original: 'Reed', changed: 'Reyes', invalid: '' };
type Payload = keyof typeof names;
const operations = {
  create: ['POST', '/Patient', 'Create patient'],
  update: ['PUT', route, 'Update patient'],
  current: ['GET', route, 'Read current'],
  history: ['GET', route + '/_history', 'View history'],
  list: ['GET', '/Patient?_count=5', 'Search patients'],
  validate: ['POST', '/Patient/$validate', 'Validate draft'],
  delete: ['DELETE', route, 'Soft delete'],
} as const;

type Operation = keyof typeof operations;
type Result = {
  method: string;
  path: string;
  status: number;
  tag: string | null;
  location: string | null;
  body: Patient | Bundle | OperationOutcome | null;
};

// The same middleware, handlers, validation and repository as the teaching API.
// The fixture stands in for verification. It produces no token and has no network access.
function session(repo: InMemoryResourceRepository, profile: Profile) {
  const principal = profiles[profile];
  return createHttpApp({
    repo,
    search,
    validation: teachingValidator,
    auth: {
      isDev: false,
      accessTtlSeconds: 0,
      can,
      verifier: {
        async verify() {
          if (profile === 'guest') throw new UnauthorizedError();
          return {
            sub: 'synthetic-exercise',
            role: profile,
            scopes: parseScopes(principal.scope),
            ...('patientId' in principal ? { patientId: principal.patientId } : {}),
          };
        },
      },
    },
  });
}

function describe(body: Result['body']) {
  if (!body)
    return 'Current record removed. Earlier versions are retained. Try Read current, then View history.';
  switch (body.resourceType) {
    case 'OperationOutcome':
      return (
        'OperationOutcome · ' +
        (body.issue.map((issue) => issue.diagnostics).join(' / ') ||
          'No validation issues. Nothing was saved.')
      );
    case 'Patient':
      return (
        'Patient/' + body.id + ' · ' + body.name?.[0]?.family + ' · version ' + body.meta?.versionId
      );
    case 'Bundle':
      return body.type === 'history'
        ? 'Instance history · newest first. Choose a version to read it.'
        : 'Search results · ' + body.total + ' visible';
  }
}

export default function PatientApi() {
  const [repo, setRepo] = useState(() => new InMemoryResourceRepository());
  const [profile, setProfile] = useState<Profile>('editor');
  const [payload, setPayload] = useState<Payload>('original');
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function run(action: Operation, version?: string) {
    if (busy) return;
    const [method, endpoint] = operations[action];
    const path = version ? route + '/_history/' + version : endpoint;
    const draft: Patient = {
      resourceType: 'Patient',
      id: recordId,
      ...(payload !== 'invalid' ? { name: [{ family: names[payload] }] } : {}),
    };
    setBusy(true);
    setError(false);
    try {
      const response = await session(repo, profile).request(path, {
        method,
        headers: { 'Content-Type': 'application/fhir+json' },
        ...(method === 'POST' || method === 'PUT' ? { body: JSON.stringify(draft) } : {}),
      });
      setResult({
        method,
        path,
        status: response.status,
        tag: response.headers.get('etag'),
        location: response.headers.get('content-location'),
        body: response.status === 204 ? null : await response.json(),
      });
      if (action === 'create' && response.status === 201) setPayload('changed');
    } catch {
      setResult(null);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setRepo(new InMemoryResourceRepository());
    setProfile('editor');
    setPayload('original');
    setResult(null);
    setError(false);
  }
  const who = profiles[profile];
  return (
    <section aria-label="Patient API sandbox" className={s.sandbox}>
      <p>
        <strong>In memory · Patient/{recordId}</strong> Create Reed, update to Reyes, then inspect
        both versions. Switch identity to test the same record with different scopes.
      </p>
      <div className={s.fields}>
        <label>
          Identity preset
          <select
            disabled={busy}
            value={profile}
            onChange={(e) => {
              setProfile(e.target.value as Profile);
              setResult(null);
              setError(false);
            }}
          >
            {Object.entries(profiles).map(([id, option]) => (
              <option key={id} value={id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Write or validate
          <select
            disabled={busy}
            value={payload}
            onChange={(e) => setPayload(e.target.value as Payload)}
          >
            <option value="original">Family name · Reed</option>
            <option value="changed">Family name · Reyes</option>
            <option value="invalid">No name or identifier</option>
          </select>
        </label>
      </div>
      <p className={s.scope}>
        Scope ·{' '}
        <code>
          {who.scope || 'No authenticated user'}
          {'patientId' in who && ' · ' + who.patientId}
        </code>
      </p>
      <div className={s.actions}>
        {(Object.keys(operations) as Operation[]).map((op) => (
          <button key={op} disabled={busy} type="button" onClick={() => run(op)}>
            {operations[op][2]}
          </button>
        ))}
        <button type="button" onClick={reset} disabled={busy}>
          Reset sandbox
        </button>
      </div>
      <div className={s.response} data-rejected={(result?.status ?? 0) >= 400}>
        <div role="status">
          {error ? (
            <strong>Could not run this request. Reset the sandbox to retry.</strong>
          ) : result ? (
            <>
              <div className={s.status}>
                <strong>HTTP {result.status}</strong>{' '}
                <code>
                  {result.method} {result.path}
                </code>
              </div>
              <p>{describe(result.body)}</p>
              {result.status === 403 && (
                <p>
                  {profile === 'other' && result.method === 'GET'
                    ? 'This identity is bound to practice-8. Search patients filters out practice-7.'
                    : 'This identity can read its own record. Writes and draft validation require write scope.'}
                </p>
              )}
              {result.tag && (
                <p>
                  <code>ETag {result.tag}</code>
                  {result.location && (
                    <>
                      {' '}
                      · <code>{result.location}</code>
                    </>
                  )}
                </p>
              )}
            </>
          ) : (
            <p>
              {profile === 'editor'
                ? 'Try Create patient to start, or Read current to check what exists.'
                : 'Try Read current and Search patients with this identity.'}
            </p>
          )}
        </div>
        {result?.body?.resourceType === 'Bundle' &&
          result.body.entry?.map((entry) => {
            const item = entry.resource;
            if (item?.resourceType !== 'Patient') return null;
            const version = item.meta?.versionId;
            return (
              <div className={s.snapshot} key={version}>
                <span>
                  {item.name?.[0]?.family}{' '}
                  {entry.response?.etag && <code>· ETag {entry.response.etag}</code>}
                </span>
                <button type="button" disabled={busy} onClick={() => run('current', version)}>
                  Read version {version}
                </button>
              </div>
            );
          })}
        {result && (
          <details>
            <summary>Inspect response</summary>
            {result.body?.resourceType === 'Bundle' && result.body.type === 'history' && (
              <p>
                History infers POST for version 1 and PUT for later versions. It omits deletes and
                labels a re-created record as an update.
              </p>
            )}
            <pre>{result.body ? JSON.stringify(result.body, null, 2) : 'No content'}</pre>
          </details>
        )}
      </div>
      <p className={s.boundary}>
        Hono runs in this tab. Identity presets replace JWT verification. Scopes and patient IDs
        govern access. No server, SQLite, audit log or clinical connection. Reset or leave Technical
        to discard this store.
      </p>
      <p className={s.links}>
        <CodeSource path="src/adapter/http/handlers.ts">Handlers</CodeSource>
        <CodeSource path="src/adapter/storage/memory/in-memory-repository.ts">Storage</CodeSource>
        <CodeSource path="src/service/auth/policy.ts">Policy</CodeSource>
        <CodeSource path="tests/integration/http-crud.test.ts">CRUD tests</CodeSource>
        <CodeSource path="web/tests/e2e/patient-api.spec.ts">Sandbox tests</CodeSource>
      </p>
    </section>
  );
}
