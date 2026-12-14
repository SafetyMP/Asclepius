import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  compareReferralGroups,
  comparisonExample,
  REFERRAL_TRANSFER_VERSION,
  scoreReferralFile,
} from '../../index';

const script = fileURLToPath(new URL('../../../scripts/referral-transfer.ts', import.meta.url));
const cli = (...args: string[]) =>
  spawnSync(
    process.execPath,
    ['--disable-warning=ExperimentalWarning', '--experimental-strip-types', script, ...args],
    { encoding: 'utf8', timeout: 3000 },
  );

describe('referral transfer CLI', () => {
  it('explains local scope and compares authored examples through the public scorer', () => {
    const help = cli('--help');
    expect(help.status).toBe(0);
    expect(help.stdout).toContain('NOT_FOR_CLINICAL_USE');
    expect(help.stdout).toContain('--compare FILE... --against FILE...');
    expect(help.stdout).toContain('--score FILE');
    for (const name of ['same', 'missing', 'unequal'] as const) {
      expect(help.stdout).toContain(`--example ${name}`);
      const { guide, walkthrough } = comparisonExample(name);
      const run = cli('--example', name);
      expect(run.status, run.stderr).toBe(0);
      expect(JSON.parse(run.stdout)).toEqual(compareReferralGroups(guide, walkthrough));
      expect(scoreReferralFile(guide[0]).totals.unsupportedReceipts).toBe(1);
    }
    expect(cli('--example', 'unknown').status).toBe(2);
  });
  it('exports seven packets without targets', () => {
    const result = cli();
    expect(result.status, result.stderr).toBe(0);
    const payload = JSON.parse(result.stdout);
    expect(payload.version).toBe(REFERRAL_TRANSFER_VERSION);
    expect(payload.packets).toHaveLength(7);
    expect(
      payload.packets.every(
        (packet: object) => Object.keys(packet).sort().join(',') === 'id,records,title',
      ),
    ).toBe(true);
  });

  it('accepts the exact bound and rejects a larger file, a directory and invalid JSON', () => {
    const dir = mkdtempSync(join(tmpdir(), 'asclepius-transfer-'));
    try {
      const file = join(dir, 'response.json');
      const text = JSON.stringify({ version: REFERRAL_TRANSFER_VERSION, responses: [] });
      writeFileSync(file, text.padEnd(16_000, ' '));
      const atLimit = cli('--score', file);
      expect(atLimit.status, atLimit.stderr).toBe(0);
      expect(JSON.parse(atLimit.stdout).totals.unobserved).toBe(7);
      writeFileSync(file, text.padEnd(16_001, ' '));
      const tooBig = cli('--score', file);
      expect(tooBig.status).toBe(2);
      expect(tooBig.stderr).toContain('Choose a small local exercise response file');
      expect(cli('--score', dir).status).toBe(2);
      writeFileSync(file, '{oops');
      expect(cli('--score', file).stderr).toContain('Invalid exercise JSON');
    } finally {
      rmSync(dir, { recursive: true });
    }
  });
  it('rescores both groups without disclosing answer rows or file names', () => {
    const dir = mkdtempSync(join(tmpdir(), 'asclepius-transfer-'));
    try {
      const { guide, walkthrough } = comparisonExample('missing');
      const left = join(dir, 'left.json');
      const right = join(dir, 'right.json');
      writeFileSync(left, JSON.stringify(guide[0]));
      writeFileSync(right, JSON.stringify(walkthrough[0]));
      const result = cli('--compare', left, '--against', right);
      expect(result.status, result.stderr).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({
        coverage: 'partial',
        sharedPackets: 6,
        guide: { included: 6, answered: 7 },
        walkthrough: { reportOpportunities: 0 },
      });
      expect(result.stdout).not.toMatch(/left.json|right.json|v1-report|feedback|disposition"/);
      expect(cli('--compare', left, '--against', left).status).toBe(2);
      writeFileSync(right, JSON.stringify({ ...walkthrough[0], version: 'old' }));
      expect(cli('--compare', left, '--against', right).status).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
