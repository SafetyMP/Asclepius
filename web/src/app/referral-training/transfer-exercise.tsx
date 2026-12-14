'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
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

function PracticeLetter() {
  const [answer, setAnswer] = useState<'file' | 'track' | null>(null);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const openLinkedPractice = () => {
      if (window.location.hash !== '#practice-letter' || !disclosure.current) return;
      disclosure.current.open = true;
      heading.current?.focus();
    };
    openLinkedPractice();
    window.addEventListener('hashchange', openLinkedPractice);
    return () => window.removeEventListener('hashchange', openLinkedPractice);
  }, []);
  return (
    <details className={styles.packet} ref={disclosure}>
      <summary>Try one practice letter first</summary>
      <section id="practice-letter" aria-labelledby="practice-title">
        <h2 id="practice-title" ref={heading} tabIndex={-1}>
          One practice letter
        </h2>
        <p>
          This is an example with feedback. It does not count in the seven-packet exercise below.
        </p>
        <dl>
          <dt>Current request</dt>
          <dd>Teaching clinic North · Referral PRACTICE-17</dd>
          <dt>Incoming report</dt>
          <dd>North sent a written report, but it names the earlier referral PRACTICE-09.</dd>
        </dl>
        <div className={styles.actions}>
          <button type="button" onClick={() => setAnswer('file')}>
            File the report
          </button>
          <button type="button" onClick={() => setAnswer('track')}>
            Keep tracking this request
          </button>
        </div>
        {answer && (
          <div className={styles.result} aria-live="polite">
            <p>
              {answer === 'track'
                ? 'Your queue entry matches the evidence.'
                : 'That would mark the wrong request as having received its report.'}
            </p>
            <p>
              <strong>Supported queue: Keep the current follow-up open.</strong> The report names
              the earlier request.
            </p>
            <p>
              <strong>Next owner: Referral coordinator.</strong> Keep both records available and ask
              North for the report tied to PRACTICE-17. No care outcome is established.
            </p>
          </div>
        )}
      </section>
    </details>
  );
}

export function TransferExercise() {
  const [showChoices, setReview] = useState(false);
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

  return (
    <article className={`${caseStyle.sheet} ${styles.exercise}`}>
      <header className={caseStyle.sheetHeader} data-case-opening="asclepius">
        <div>
          <p className={caseStyle.documentLabel}>Referral intake · Seven practice cases</p>
          <h1>What belongs on the next shift’s list?</h1>
          <p>
            You’re the referral coordinator at shift change. Seven packets have arrived. A filing
            mistake could make a colleague chase a report twice or miss one that’s still due.
          </p>
          <p className={caseStyle.decision}>
            Choose the next action, who owns it and which record supports your decision.
            Review your choices after all seven.
          </p>
          <a className={caseStyle.start} href="#packet-1">
            Start with Packet 1
          </a>
        </div>
        <div className={styles.notice}>
          <p>
            <strong>Not for clinical use.</strong> Every record is fictional. This exercise does
            not send, file, close, or change a referral.
          </p>
          <Link className="text-link" href="/referral-review">
            Return to Maya’s worked example
          </Link>
          <p>
            <Link className="text-link" href="/referral-training/compare">
              Compare two training groups
            </Link>
          </p>
        </div>
      </header>
      <PracticeLetter />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          review();
        }}
      >
        {referralCases.map((packet, index) => (
          <fieldset
            className={styles.packet}
            key={packet.id}
            id={`packet-${index + 1}`}
            disabled={result !== null}
            ref={index === 0 ? firstPacket : undefined}
            tabIndex={index === 0 ? -1 : undefined}
          >
            <legend>{packet.title}</legend>
            <ul>
              {packet.records.map((record) => (
                <li key={record}>{record}</li>
              ))}
            </ul>
            <div className={styles.choices}>
              {fields.map(({ name, label, options }) => (
                <label key={name}>
                  {label}
                  <select
                    value={values[packet.id]?.[name] ?? ''}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      setValues((current) => ({
                        ...current,
                        [packet.id]: { ...current[packet.id], [name]: value },
                      }));
                    }}
                    required
                  >
                    <option value="">Choose…</option>
                    {Object.entries(options).map(([key, choice]) => (
                      <option key={key} value={key}>
                        {choice}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {!result && (
          <div className={styles.actions}>
            <p role="status">
              {filled} of {referralCases.length} packets answered
            </p>
            <button type="submit" disabled={!done}>
              Review all seven answers
            </button>
          </div>
        )}
      </form>
      {result && (
        <section className={styles.result} aria-labelledby="transfer-results">
          <h2 id="transfer-results" ref={heading} tabIndex={-1}>
            Review your handoff decisions
          </h2>
          <p>
            <strong>
              {result.totals.correct} of {result.totals.scored}
            </strong>{' '}
            packets had a supported decision, next owner and reason.
          </p>
          <ul>
            <li>Unsupported report receipts: {result.totals.unsupportedReceipts}</li>
            <li>Missed supported receipts: {result.totals.missedReceipts}</li>
            <li>Incorrect queue decisions: {result.totals.incorrectDispositions}</li>
            <li>Incorrect owners: {result.totals.incorrectOwners}</li>
            <li>Incorrect reasons: {result.totals.incorrectEvidence}</li>
          </ul>
          <div className={styles.actions}>
            <button type="button" aria-pressed={showChoices} onClick={()=>setReview(!showChoices)}>{showChoices?'Hide my choices':'Inspect my choices'}</button>
          </div>
          <ol>
            {result.rows.map((row,index) => (
              <li key={row.id}>
                <p>
                  {row.dispositionCorrect && row.ownerCorrect && row.evidenceCorrect
                    ? 'All three choices supported.'
                    : 'Revisit this packet.'}{' '}
                  {row.feedback}
                </p>
                {showChoices && <dl>
                  {fields.map(({name,label,options})=><div key={name}>
                    <dt>{label} · {row[name==='owner'?'ownerCorrect':name==='disposition'?'dispositionCorrect':'evidenceCorrect']?'Supported':'Reconsider'}</dt>
                    <dd>{Object.entries(options).find(([code])=>code===answers[index]?.[name])?.[1]}</dd>
                  </div>)}
                </dl>}
              </li>
            ))}
          </ol>
          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => {
                setReview(false);
                setValues({});
                setResult(null);
                requestAnimationFrame(() => firstPacket.current?.focus());
              }}
            >
              Start over
            </button>
          </div>
          <p>
            Your answers stay in this practice session. Start over to try the same cases after feedback.
          </p>
        </section>
      )}
    </article>
  );
}
