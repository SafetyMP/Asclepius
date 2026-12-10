import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { REFERRAL_TRANSFER_VERSION } from './transfer';

const script = fileURLToPath(new URL('../../../scripts/referral-transfer.ts', import.meta.url));
const cli = (...args: string[]) =>
  spawnSync(
    process.execPath,
    ['--disable-warning=ExperimentalWarning', '--experimental-strip-types', script, ...args],
    { encoding: 'utf8', timeout: 3000 },
  );

describe('referral transfer CLI', () => {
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
});
