import Database from 'better-sqlite3';
import { expect, it } from 'vitest';
import { InMemoryAuditLogger } from '@/adapter/audit/memory/in-memory-audit-logger';
import { SqliteAuditLogger } from '@/adapter/audit/sqlite/sqlite-audit-logger';
import { computeHash } from '@/port/audit';

it('both storage verifiers reject a linked, correctly hashed row in the wrong position', () => {
  const input = {
    principal: { sub: 'fixture', role: 'tester', scopesJson: '[]' },
    method: 'GET',
    path: '/synthetic',
    status: 200,
  };
  const db = new Database(':memory:');
  try {
    const memory = new InMemoryAuditLogger();
    const sqlite = new SqliteAuditLogger(db);
    for (const logger of [memory, sqlite]) {
      logger.record(input);
      const row = { ...logger.record(input), sequence: 3 };
      const hash = computeHash(row);
      if (logger === memory) {
        memory.__mutateEntry(2, () => ({ ...row, hash }));
      } else {
        db.prepare('UPDATE audit_entry SET sequence = ?, entry_hash = ? WHERE sequence = 2').run(
          row.sequence,
          hash,
        );
      }
      expect(logger.verify()).toEqual({ ok: false, totalEntries: 2, brokenAt: 2 });
    }
  } finally {
    db.close();
  }
});
