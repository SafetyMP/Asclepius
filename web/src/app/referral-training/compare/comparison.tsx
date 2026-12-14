'use client';

import { useState } from 'react';
import { compareReferralGroups, comparisonExample } from '@/domain/referral-training/transfer';
import styles from './compare.module.css';

const examples = {
  same: 'Same score',
  missing: 'Missing reports',
  unequal: 'Unequal groups',
};
type Counts = ReturnType<typeof compareReferralGroups>['guide'];
const measures = [
  ['All three choices correct', 'correct', 'included'],
  ['Unsupported receipts', 'unsupportedReceipts', 'nonReportOpportunities'],
  ['Missed reports', 'missedReceipts', 'reportOpportunities'],
  ['Wrong queue decision', 'incorrectDispositions', 'included'],
  ['Wrong next owner', 'incorrectOwners', 'included'],
  ['Wrong evidence', 'incorrectEvidence', 'included'],
] as const;

function ratio(count: number, total: number) {
  return total ? count + ' of ' + total : 'No cases';
}

function results(group: Counts, field: keyof Counts, denominator: keyof Counts) {
  const value = ratio(group[field], group[denominator]);
  return field === 'unsupportedReceipts' || field === 'missedReceipts'
    ? <strong>{value}</strong> : value;
}

export function Comparison() {
  const [example, setExample] = useState<keyof typeof examples>('same');
  const [focus,setFocus]=useState<'early'|'missed'|null>(null);
  const files = comparisonExample(example);
  const report = compareReferralGroups(files.guide, files.walkthrough);
  const { guide, walkthrough } = report;

  return (
    <>
      <div className={styles.controls} role="group" aria-label="Compare fictional attempts">
        {(['same', 'missing', 'unequal'] as const).map(key => (
          <button key={key} type="button" aria-pressed={example === key} onClick={() => {setFocus(null);setExample(key)}}>
            {examples[key]}
          </button>
        ))}
      </div>
      <section aria-label="Shared packet results">
        <div className={styles.interpretation} aria-live="polite" aria-atomic="true">
          <h2>{report.sharedPackets} of {report.totalPackets} packets answered by everyone</h2>
          {report.coverage === 'partial' ? (
            <p>
              Pause the comparison. The walkthrough group skipped the only packet with a new report.
              Neither group has a shared chance to miss one. Get the missing responses before judging
              either method.
            </p>
          ) : (
            <p>
              {guide.attempts === walkthrough.attempts
                ? 'Both groups got ' + ratio(guide.correct, guide.included) + ' right.'
                : 'One extra walkthrough attempt got every choice right. Two missed reports now span three chances.'}
              {' '}Coach the guide group on distinguishing a question from a report.
              Have the walkthrough group practice recognizing a linked report.
            </p>
          )}
        </div>
        <table>
          <caption>Group results on shared packets</caption>
          <thead><tr><th scope="col">Measure</th><th scope="col">Desk guide</th><th scope="col">Walkthrough</th></tr></thead>
          <tbody>
            <tr><th scope="row">Attempts</th><td>{guide.attempts}</td><td>{walkthrough.attempts}</td></tr>
            <tr><th scope="row">Answered before matching</th>
              <td>{ratio(guide.answered,guide.assigned)}</td><td>{ratio(walkthrough.answered,walkthrough.assigned)}</td>
            </tr>
            {measures.map(([label, field, denominator]) => (
              <tr key={field}><th scope="row">{label}</th>
                <td>{results(guide,field,denominator)}</td>
                <td>{results(walkthrough,field,denominator)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p>
        Only packets answered in every attempt enter the scores. Count premature filings
        where no new receipt belongs, and misses where a new receipt belongs.
        Other mistakes can overlap on one packet.
      </p>
      <h2>Choose the next coaching session</h2>
      <div className={styles.controls}>
        <button type="button" aria-pressed={focus==='early'} onClick={()=>setFocus('early')}>Review early filings</button>
        <button type="button" aria-pressed={focus==='missed'} onClick={()=>setFocus('missed')}>Review missed reports</button>
      </div>
      {focus && <p role="status" className={styles.interpretation}>
        {focus==='early' ? 'The guide group filed too early on '+ratio(guide.unsupportedReceipts,guide.nonReportOpportunities)+' occasions. Have them distinguish a request for instructions from a report.' : walkthrough.reportOpportunities ? 'The walkthrough group missed '+ratio(walkthrough.missedReceipts,walkthrough.reportOpportunities)+' reports. Practice the letter that confirms a missed visit.' : 'Neither group has a shared report to judge. Recover the skipped packet before targeting this lesson.'}
      </p>}
    </>
  );
}
