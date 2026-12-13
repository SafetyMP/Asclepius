import { describe, expect, it } from 'vitest';
import { compareReferralGroups, comparisonExample, REFERRAL_TRANSFER_VERSION } from './transfer';

describe('two versions of the same intake exercise', () => {
  it('separates missed and unsupported receipts when overall totals tie', () => {
    const { guide, walkthrough } = comparisonExample('same');
    const report = compareReferralGroups(guide, walkthrough);
    expect(report.coverage).toBe('complete');
    expect(report.guide).toMatchObject({
      correct: 12,
      included: 14,
      nonReportOpportunities: 12,
      unsupportedReceipts: 2,
      missedReceipts: 0,
    });
    expect(report.walkthrough).toMatchObject({
      correct: 12,
      included: 14,
      reportOpportunities: 2,
      missedReceipts: 2,
      unsupportedReceipts: 0,
    });
    expect(JSON.stringify(report)).not.toMatch(/v1-report|coordinator|responses|feedback|Task\//);
    expect(compareReferralGroups(walkthrough, guide).walkthrough).toEqual(report.guide);
  });
  it('retains opportunity counts when group sizes differ', () => {
    const { guide, walkthrough } = comparisonExample('unequal');
    expect(compareReferralGroups(guide, walkthrough).walkthrough).toMatchObject({
      attempts: 3,
      assigned: 21,
      included: 21,
      correct: 19,
      missedReceipts: 2,
      reportOpportunities: 3,
      incorrectOwners: 2,
      incorrectEvidence: 2,
    });
  });
  it('removes a packet on both sides when even one attempt has no response', () => {
    const { guide, walkthrough } = comparisonExample('same');
    const incomplete = comparisonExample('missing').walkthrough.slice(0, 1);
    const report = compareReferralGroups(guide, [...walkthrough, ...incomplete]);
    expect(report.coverage).toBe('partial');
    expect(report.sharedPackets).toBe(6);
    expect(report.guide).toMatchObject({ answered: 14, included: 12, reportOpportunities: 0 });
    expect(report.walkthrough).toMatchObject({
      answered: 20,
      assigned: 21,
      included: 18,
      reportOpportunities: 0,
      missedReceipts: 0,
    });
  });
  it('marks zero common cases, rejects empty groups, extra fields and mixed versions', () => {
    const { guide } = comparisonExample('same');
    const file = { version: REFERRAL_TRANSFER_VERSION, responses: [] };
    expect(compareReferralGroups(guide, [file]).coverage).toBe('none');
    expect(() => compareReferralGroups(guide, [])).toThrow();
    expect(() => compareReferralGroups(guide, [{ ...file, version: 'v0' }])).toThrow();
    expect(() => compareReferralGroups(guide, [{ ...file, name: 'forbidden' }])).toThrow();
    expect(() =>
      compareReferralGroups([file], [{ ...file, responses: [{ id: 'unexpected' }] }]),
    ).toThrow();
  });
});
