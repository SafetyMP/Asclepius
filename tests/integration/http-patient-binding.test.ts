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
  JWT_SECRET: 'synthetic-test-key-32-characters-long',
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
