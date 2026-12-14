'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  FileCheck2,
  MailOpen,
  PhoneCall,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useHydrated } from '@/lib/use-hydrated';
import { currentRef, mail, queueOutcome, useStudy, type Decision } from './referral-review/shift';
import s from './shift-practice.module.css';

// The trace lists comparison letters A/B. During a shift they arrive in time order.
const arrivals = [mail[0], mail[2], mail[1]] as const;
const actions = { track: 'Keep on call list', received: 'Log report received' };
const prompts = {
  C16: 'What did Cedar finish, and which document is still missing?',
  C24: 'Which request did the sender actually cite?',
  C40: 'Can a report arrive even when the visit never took place?',
};

function score(choices: Decision[]) {
  return arrivals.flatMap((document, index) => {
    const decision = choices[index];
    if (!decision) return [];
    return [{ document, decision, ...queueOutcome(document, decision) }];
  });
}

function Summary({ choices, restart }: { choices: Decision[]; restart: () => void }) {
  const rows = score(choices);
  const early = rows.filter((row) => !row.supported && row.decision === 'received');
  const missed = rows.filter((row) => !row.supported && row.decision === 'track');
  const runs = [
    ['Your shift', rows],
    ['File every message', score(arrivals.map(() => 'received'))],
    ['Wait for a completed visit', score(arrivals.map(() => 'track'))],
  ] as const;
  return (
    <div className={s.results}>
      <p className={s.label}>Willow Teaching Clinic · Fictional shift</p>
      <h2 tabIndex={-1} id="arrival">
        Your coaching note
      </h2>
      <p>
        <strong>For the team lead. </strong>
        {early.length > 0 &&
          'Rehearse matching the report to the open request so an unanswered referral stays visible. '}
        {missed.length > 0 &&
          'Practice recognizing a report even when a visit falls through, so the next shift avoids chasing a reply twice. '}
        {!early.length &&
          !missed.length &&
          'The request stayed visible through both early messages and the matching report reached review. Check that judgment on a new referral before reducing supervision.'}
      </p>
      <table>
        <caption>Same three messages, different filing habits</caption>
        <thead>
          <tr>
            <th scope="col">Approach</th>
            <th scope="col">Filed too early</th>
            <th scope="col">Missed report</th>
          </tr>
        </thead>
        <tbody>
          {runs.map(([label, run]) => {
            return (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{run.filter((r) => !r.supported && r.decision === 'received').length} of 2</td>
                <td>{run.filter((r) => !r.supported && r.decision === 'track').length} of 1</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={s.small}>
        Two messages lacked a matching report. One contained it. Each checkpoint starts with the
        corrected list. These counts describe practice choices only.
      </p>
      <h3>Discuss at handoff</h3>
      {rows.map((row) => (
        <div className={s.note} key={row.document.id}>
          <strong>
            {row.document.time} · {row.document.id}
          </strong>
          <div>
            <strong>
              {actions[row.decision]} · {row.supported ? 'Supported' : 'Revisit'}
            </strong>
            <p>{row.supported ? row.rationale : prompts[row.document.id]}</p>
          </div>
        </div>
      ))}
      <div className={s.actions}>
        <button type="button" onClick={() => window.print()}>
          <Printer size={18} />
          Print coaching note
        </button>
        <button type="button" onClick={restart}>
          <RotateCcw size={18} />
          Replay shift
        </button>
      </div>
    </div>
  );
}

function Clock({ time }: { time: string }) {
  const [h, m] = time.split(':').map(Number);
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" width="104" height="104">
      <circle cx="50" cy="50" r="48" fill="white" stroke="#648bca" strokeWidth="3" />
      {Array.from({ length: 60 }, (_, i) => (
        <path
          key={i}
          d={i % 5 ? 'M50 6v3' : 'M50 6v8'}
          stroke="#325393"
          strokeWidth={i % 5 ? 0.8 : 2.5}
          transform={`rotate(${i * 6} 50 50)`}
        />
      ))}
      <g stroke="#21355a" strokeWidth="4" strokeLinecap="round">
        <path d="M50 50V28" transform={`rotate(${h * 30 + m / 2} 50 50)`} />
        <path stroke="#d5564b" d="M50 50V17" transform={`rotate(${m * 6} 50 50)`} />
      </g>
      <circle cx="50" cy="50" r="4" fill="#d5564b" />
    </svg>
  );
}

export function ShiftPractice() {
  const {
    arrivalIndex: index,
    setArrivalIndex: setIndex,
    shiftChoices: choices,
    setShiftChoices: setChoices,
  } = useStudy();
  const hydrated = useHydrated();
  const router = useRouter();
  const focus = useRef(false);
  useEffect(() => {
    const hash = window.location.hash;
    if (
      ['#pilot-title', '#decision-title', '#desk-title', '#why-open', '#framework'].includes(hash)
    ) {
      router.replace('/referral-review/' + hash);
    }
  }, [router]);
  useEffect(() => {
    if (focus.current) {
      document.getElementById(choices.length > index ? 'feedback' : 'arrival')?.focus();
      focus.current = false;
    }
  }, [index, choices]);

  const item = arrivals[index];
  const result = score(choices)[index];
  return (
    <article className={s.session} data-case-opening="asclepius">
      <header className={s.intro}>
        <p className={s.label}>Referral training · Fictional shift</p>
        <h1>When can you stop calling Cedar?</h1>
        <p>
          You coordinate referrals at Willow Clinic. Close too early and Maya’s unanswered request
          drops off the list. Wait too long and staff chase the same report twice.
        </p>
      </header>
      {item ? (
        <section className={s.desk} aria-label="Shift exercise">
          <div className={s.log}>
            <div className={s.face}>
              <Clock time={item.time} />
              <div>
                <p className={s.label}>Willow · Intake</p>
                <strong>{item.time}</strong>
              </div>
            </div>
            <ol aria-label="Inbox timeline">
              {arrivals.map((entry, i) => (
                <li key={entry.id} aria-current={i === index ? 'step' : undefined}>
                  {i < index ? <Check size={16} aria-label="Reviewed" /> : <span>{i + 1}</span>}
                  {entry.time}
                </li>
              ))}
            </ol>
            <p className={s.label}>On the call list</p>
            <h2>Maya Chen</h2>
            <p>Awaiting Cedar’s written report for the November 13 referral.</p>
            <code>{currentRef}</code>
          </div>
          <div className={s.inbox}>
            <div className={s.meta}>
              <MailOpen size={19} aria-hidden /> {item.sender}{' '}
              <span>
                {index + 1} of {arrivals.length}
              </span>
            </div>
            <h2 id="arrival" tabIndex={-1}>
              {item.document}
            </h2>
            <p>{item.note}</p>
            <div className={s.reference}>
              Cedar cites <code>{item.reference}</code>
            </div>
            {result ? (
              <section className={s.feedback} aria-labelledby="feedback">
                <h3 id="feedback" tabIndex={-1}>
                  {result.supported ? 'Supported' : 'Correction needed'} · {result.queue}
                </h3>
                <p>{result.next}</p>
                <p>{result.rationale}</p>
                <button
                  type="button"
                  onClick={() => {
                    focus.current = true;
                    setIndex(index + 1);
                  }}
                >
                  {index === arrivals.length - 1
                    ? 'See coaching note'
                    : result.supported
                      ? 'Next message'
                      : 'Correct list and continue'}
                  <ArrowRight size={18} />
                </button>
              </section>
            ) : (
              <>
                <h3>What should the next shift see?</h3>
                <div className={s.actions}>
                  {(['track', 'received'] as const).map((decision) => (
                    <button
                      key={decision}
                      type="button"
                      disabled={!hydrated}
                      onClick={() => {
                        focus.current = true;
                        setChoices([...choices, decision]);
                      }}
                    >
                      {decision === 'track' ? <PhoneCall size={18} /> : <FileCheck2 size={18} />}
                      {actions[decision]}
                    </button>
                  ))}
                </div>
                <p className={s.small}>
                  After three decisions, your team lead can see what to rehearse. Nothing is sent or
                  filed.
                </p>
              </>
            )}
          </div>
        </section>
      ) : (
        <Summary
          choices={choices}
          restart={() => {
            focus.current = true;
            setChoices([]);
            setIndex(0);
          }}
        />
      )}
      <nav className={s.next} aria-label="Continue training">
        <span>
          <strong>For coordinators</strong>
          <Link href="/referral-training">Try a fresh referral packet set</Link>
        </span>
        <span>
          <strong>For educators</strong>
          <Link href="/referral-training/compare">Compare two training groups</Link>
        </span>
        <span>
          <strong>For managers</strong>
          <Link href="/referral-review/#pilot-title">Estimate onboarding time</Link>
        </span>
      </nav>
    </article>
  );
}
