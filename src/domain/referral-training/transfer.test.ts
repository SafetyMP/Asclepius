import { describe, expect, it } from 'vitest';
import { referralCases, scoreReferralTransfer } from './transfer';

const answer = (id: string, disposition: string, owner: string, evidence: string) => ({
  id,
  disposition,
  owner,
  evidence,
});

describe('synthetic referral transfer exercise', () => {
  it('scores the current matched report without calling care complete', () => {
    const report = scoreReferralTransfer([
      answer('v1-report', 'record-report', 'referring-clinician', 'current-report'),
    ]);
    expect(report.totals).toMatchObject({
      scored: 1,
      correct: 1,
      unobserved: 6,
      unsupportedReceipts: 0,
    });
    expect(report.rows[0]?.feedback).toMatch(/does not establish that care occurred/i);
  });

  it('counts an apparent close on a matching question as an unsupported receipt', () => {
    const report = scoreReferralTransfer([
      answer('v1-question', 'record-report', 'referring-clinician', 'current-report'),
    ]);
    expect(report.totals).toMatchObject({ unsupportedReceipts: 1, incorrectDispositions: 1 });
  });

  it('preserves a report on an old route without treating it as the current route', () => {
    const correct = answer('v1-redirect', 'reconcile-route', 'referral-routing', 'previous-route');
    const report = scoreReferralTransfer([correct]);
    expect(report.totals.correct).toBe(1);
    expect(report.rows[0]?.feedback).toMatch(/do not clear the current route/i);
  });

  it('distinguishes missing identity, task status, a duplicate and a decline', () => {
    const report = scoreReferralTransfer([
      answer('v1-unlinked', 'match-first', 'coordinator', 'missing-link'),
      answer('v1-task', 'keep-open', 'coordinator', 'task-only'),
      answer('v1-repeat', 'already-accounted', 'coordinator', 'already-filed'),
      answer('v1-decline', 'reconcile-route', 'referral-routing', 'decline-not-report'),
    ]);
    expect(report.totals).toMatchObject({ scored: 4, correct: 4, unobserved: 3 });
  });

  it('rejects duplicate, unknown, or free-text records instead of accepting outside evidence', () => {
    const row = answer('v1-report', 'record-report', 'referring-clinician', 'current-report');
    expect(() => scoreReferralTransfer([row, row])).toThrow(/duplicate/i);
    expect(() => scoreReferralTransfer([{ ...row, id: 'unknown' }])).toThrow(/unknown/i);
    expect(() => scoreReferralTransfer([{ ...row, note: 'never send real records' }])).toThrow(
      /only/i,
    );
    expect(() => scoreReferralTransfer([{ ...row, evidence: 'arbitrary text' }])).toThrow(
      /choice/i,
    );
  });

  it('reports missed valid work and wrong reasons separately and ships no targets in learner packets', () => {
    expect(
      scoreReferralTransfer([answer('v1-report', 'keep-open', 'coordinator', 'task-only')]).totals,
    ).toMatchObject({ missedReceipts: 1, incorrectEvidence: 1, incorrectOwners: 1 });
    expect(referralCases).toHaveLength(7);
    expect(referralCases.every((item) => !('expected' in item))).toBe(true);
  });
});
