import { randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { JwtAccessTokenIssuer } from '@/adapter/auth/jwt-issuer';
import { JwtAccessTokenVerifier } from '@/adapter/auth/jwt-verifier';
import { createHttpApp } from '@/adapter/http/app';
import { InMemoryResourceRepository } from '@/adapter/storage/memory/in-memory-repository';
import { loadConfig } from '@/config';
import { parseScopes } from '@/port/auth';
import { can } from '@/service/auth/policy';
import { search } from '@/service/search';

const config = loadConfig({
  NODE_ENV: 'test',
  JWT_SECRET: randomBytes(32).toString('hex'),
});

describe('explicitly targeted patient operations', () => {
  it.each([
    { label: 'matching binding', scopes: 'patient/*.*', claim: 'p1', target: 'p1', status: 200 },
    { label: 'different binding', scopes: 'patient/*.*', claim: 'p1', target: 'p2', status: 403 },
    {
      label: 'mixed scopes retain binding',
      scopes: 'patient/Patient.read user/*.*',
      claim: 'p1',
      target: 'p2',
      status: 403,
    },
    { label: 'missing claim', scopes: 'patient/*.*', claim: undefined, target: 'p2', status: 200 },
    { label: 'non-patient scope', scopes: 'user/*.*', claim: 'p1', target: 'p2', status: 200 },
    {
      label: 'malformed bound identifier',
      scopes: 'patient/*.*',
      claim: 'bad id',
      target: 'bad id',
      status: 403,
    },
  ])('$label', async ({ scopes, claim, target, status }) => {
    const repo = new InMemoryResourceRepository();
    for (const id of ['p1', 'p2']) repo.create({ resourceType: 'Patient', id });
    const evaluate = vi.fn(async () => ({ cards: [] }));
    const check = vi.fn(() => []);
    const lookup = vi.fn(search);
    const app = createHttpApp({
      repo,
      search: lookup,
      cds: { evaluate },
      ddi: { check },
      auth: {
        verifier: new JwtAccessTokenVerifier(config),
        can,
        isDev: false,
        accessTtlSeconds: 300,
      },
    });
    const token = await new JwtAccessTokenIssuer(config).issue({
      sub: 'synthetic-reviewer',
      role: 'tester',
      scopes: parseScopes(scopes),
      ...(claim === undefined ? {} : { patientId: claim }),
    });
    const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
    expect((await app.request(`/Patient/${encodeURIComponent(target)}`, { headers })).status).toBe(
      status,
    );
    const cds = await app.request('/cds-services/all', {
      method: 'POST',
      headers,
      body: JSON.stringify({ context: { patientId: target } }),
    });
    expect(cds.status).toBe(status);
    const ddi = await app.request('/MedicationRequest/$check-interactions', {
      method: 'POST',
      headers,
      body: JSON.stringify({ patientId: target }),
    });
    expect(ddi.status).toBe(status);
    if (status === 403) {
      expect(evaluate).not.toHaveBeenCalled();
      expect(lookup).not.toHaveBeenCalled();
      expect(check).not.toHaveBeenCalled();
    } else {
      expect(evaluate).toHaveBeenCalledWith(target, repo);
      expect(lookup).toHaveBeenCalledWith('MedicationRequest', `patient=${target}`, repo);
      expect(check).toHaveBeenCalledTimes(1);
    }
  });
});

describe('patient collection binding', () => {
  it.each(['GET', 'POST'])(
    'uses admitted rows for entries, counts, and links with %s search',
    async (method) => {
      const repo = new InMemoryResourceRepository();
      for (const id of ['first', 'mine', 'third']) {
        repo.create({ resourceType: 'Patient', id, name: [{ family: id }] });
        repo.create({
          resourceType: 'Observation',
          id: 'obs-' + id,
          status: 'final',
          code: { text: 'Fixture' },
          subject: { reference: 'Patient/' + id },
        });
      }
      const app = createHttpApp({
        repo,
        search,
        auth: {
          verifier: new JwtAccessTokenVerifier(config),
          can,
          isDev: false,
          accessTtlSeconds: 300,
        },
      });
      const issuer = new JwtAccessTokenIssuer(config);
      async function collect(
        scopes: string,
        claim: string | undefined,
        query: string,
        type = 'Patient',
      ) {
        const token = await issuer.issue({
          sub: 'synthetic-reviewer',
          role: 'tester',
          scopes: parseScopes(scopes),
          ...(claim === undefined ? {} : { patientId: claim }),
        });
        const headers = {
          authorization: `Bearer ${token}`,
          'content-type': 'application/x-www-form-urlencoded',
        };
        const res =
          method === 'POST'
            ? await app.request(`/${type}/_search`, { method, headers, body: query })
            : await app.request(`/${type}?${query}`, { method, headers });
        expect(res.status).toBe(200);
        return (await res.json()) as {
          entry?: { resource: { id: string } }[];
          total: number;
          link: { relation: string }[];
        };
      }
      const scopes = 'patient/Patient.read user/Patient.read';
      const mine = await collect(scopes, 'mine', '_count=1');
      expect(mine.entry?.map((row) => row.resource.id)).toEqual(['mine']);
      expect(mine.total).toBe(1);
      expect(mine.link.some((row) => row.relation === 'next')).toBe(false);
      expect((await collect(scopes, 'mine', '_id=third')).total).toBe(0);
      const chained = 'patient/*.read';
      expect((await collect(chained, 'mine', 'subject.name=mine', 'Observation')).total).toBe(1);
      expect((await collect(chained, 'mine', 'subject.name=third', 'Observation')).total).toBe(0);
      expect(
        (await collect('user/Observation.read', undefined, 'subject.name=mine', 'Observation'))
          .total,
      ).toBe(0);
      expect((await collect(scopes, 'bad id', '')).total).toBe(0);
      expect((await collect(scopes, undefined, '')).total).toBe(3);
      expect((await collect('user/Patient.read', 'mine', '')).total).toBe(3);
    },
  );
});
