'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  REFERRAL_TRANSFER_VERSION,
  dispositions,
  evidenceTypes,
  owners,
  referralCases,
  scoreReferralTransfer,
} from '@/domain/referral-training/transfer';
import caseStyle from '../referral-review/case.module.css';
import styles from './transfer.module.css';

type Field = 'disposition' | 'owner' | 'evidence';
type Selections = Partial<Record<string, Partial<Record<Field, string>>>>;
const fields = [
  { name: 'disposition', label: 'Queue decision', options: dispositions },
  { name: 'owner', label: 'Next owner', options: owners },
  { name: 'evidence', label: 'Decisive record', options: evidenceTypes },
] as const;

export function TransferExercise() {
  const [values, setValues] = useState<Selections>({});
  const [result, setResult] = useState<ReturnType<typeof scoreReferralTransfer> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstPacket = useRef<HTMLFieldSetElement>(null);
  const answers = referralCases.map(({ id }) => ({ id, ...values[id] }));
  const filled = answers.filter((row) => fields.every((field) => Boolean(row[field.name]))).length;
  const done = filled === referralCases.length;

  function review() {
    if (!done) return;
    setResult(scoreReferralTransfer(answers));
    requestAnimationFrame(() => heading.current?.focus());
  }

  function download() {
    if (!result) return;
    const bytes = JSON.stringify({ version: REFERRAL_TRANSFER_VERSION, responses: answers }, null, 2);
    const url = URL.createObjectURL(new Blob([`${bytes}\n`], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'asclepius-referral-choices.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <article className={`${caseStyle.sheet} ${styles.exercise}`}>
      <header className={caseStyle.sheetHeader}>
        <p className={caseStyle.documentLabel}>Referral intake · Practice after the walkthrough</p>
        <h1>What belongs on the next shift’s list?</h1>
        <p>Read seven new packets. Decide what the current follow-up queue should show, which record supports your choice, and who should act next. Review your reasoning after all seven.</p>
        <p><strong>Not for clinical use.</strong> Every record is fictional. This exercise does not send, file, close, or change a referral.</p>
        <Link className="text-link" href="/referral-review">Return to Maya’s worked example</Link>
      </header>
      <form onSubmit={(event) => { event.preventDefault(); review(); }}>
        {referralCases.map((packet, index) => (
          <fieldset className={styles.packet} key={packet.id} disabled={result !== null} ref={index === 0 ? firstPacket : undefined} tabIndex={index === 0 ? -1 : undefined}>
            <legend>{packet.title}</legend>
            <ul>{packet.records.map((record) => <li key={record}>{record}</li>)}</ul>
            <div className={styles.choices}>
              {fields.map(({ name, label, options }) => (
                <label key={name}>{label}
                  <select value={values[packet.id]?.[name] ?? ''} onChange={(event) => {
                    const value = event.currentTarget.value;
                    setValues((current) => ({ ...current, [packet.id]: { ...current[packet.id], [name]: value } }));
                  }} required>
                    <option value="">Choose…</option>
                    {Object.entries(options).map(([key, choice]) => <option key={key} value={key}>{choice}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {!result && <div className={styles.actions}><p role="status">{filled} of {referralCases.length} packets answered</p>
          <button type="submit" disabled={!done}>Review all seven answers</button></div>}
      </form>
      {result && (
        <section className={styles.result} aria-labelledby="transfer-results">
          <h2 id="transfer-results" ref={heading} tabIndex={-1}>Review your handoff decisions</h2>
          <p><strong>{result.totals.correct} of {result.totals.scored}</strong> packets had a supported decision, next owner and reason.</p>
          <ul>
            <li>Unsupported report receipts: {result.totals.unsupportedReceipts}</li>
            <li>Missed supported receipts: {result.totals.missedReceipts}</li>
            <li>Incorrect queue decisions: {result.totals.incorrectDispositions}</li>
            <li>Incorrect owners: {result.totals.incorrectOwners}</li>
            <li>Incorrect reasons: {result.totals.incorrectEvidence}</li>
          </ul>
          <ol>
            {result.rows.map((row) => <li key={row.id}>
              <p>{row.dispositionCorrect && row.ownerCorrect && row.evidenceCorrect ? 'All three choices supported.' : 'Revisit this packet.'} {row.feedback}</p>
            </li>)}
          </ol>
          <div className={styles.actions}>
            <button type="button" onClick={download}>Download choices</button>
            <button type="button" onClick={() => { setValues({}); setResult(null); requestAnimationFrame(() => firstPacket.current?.focus()); }}>Start over</button>
          </div>
          <p>The download contains only case IDs and selected choices. Nothing is transmitted or stored; repeat attempts here are practice, not a secure exam.</p>
        </section>
      )}
    </article>
  );
}
