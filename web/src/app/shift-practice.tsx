'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  FileCheck2,
  Hospital,
  Stethoscope,
  NotebookPen,
  PhoneCall,
  RotateCcw,
} from 'lucide-react';
import { useHydrated } from '@/lib/use-hydrated';
import {
  currentRef,
  mail,
  queueOutcome,
  receiptSupported,
  requestName,
  useStudy,
  type Decision,
} from './referral-review/shift';
import { TechnicalReplay } from './technical-replay';
import { Mentor, walkthroughMinutes } from './mentor';
import s from './shift-practice.module.css';

// The trace lists comparison letters A/B. During a shift they arrive in time order.
const arrivals = [mail[0], mail[2], mail[1]] as const;
const actions = { track: 'Keep on call list', received: 'Log report received' };
// Fictional messages retell the same three source documents in the sender’s voice.
const messages = {
  C16: 'We’ve finished arranging Maya’s referral. Her visit is scheduled.',
  C24: 'Here is our specialist’s signed report for Maya. We’ve omitted the clinical details.',
  C40: 'Our signed report confirms that Maya did not attend the appointment.',
};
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

function Handoff({ document }: { document: (typeof arrivals)[number] }) {
  const received = receiptSupported(document, currentRef);
  return (
    <dl aria-label="Maya’s November 13 referral after review" className={s.handoff}>
      <div>
        <dt>Visit</dt>
        <dd>{document.id === 'C40' ? 'Did not take place' : 'Scheduled'}</dd>
      </div>
      <div>
        <dt>Report for November 13</dt>
        <dd>
          {received ? 'Received' : document.consultant ? 'Only an earlier report' : 'Still needed'}
        </dd>
      </div>
      <div>
        <dt>Next owner</dt>
        <dd>{received ? 'Sam Rivera, clinician' : 'Willow’s coordinator'}</dd>
      </div>
    </dl>
  );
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
      <p className={s.takeaway}>
        <strong>After the final check</strong> · Maya’s visit fell through, but the report matched.
        Willow’s coordinator can stop calling Cedar. Sam Rivera now owns the follow-up with Maya.
      </p>
      <Mentor />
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
            {row.document.time}
            <br />
            {requestName(row.document.reference)}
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
        <p className={s.label}>Connected care · Fictional training shift</p>
        <h1>When can you stop calling Cedar?</h1>
        <p>
          You lead Willow Clinic’s referral desk. Mentors spend{' '}
          <strong>{walkthroughMinutes} minutes per new hire</strong>. Can practice cut that time
          without losing track of missing reports or making repeat calls to Cedar’s specialists?
        </p>
      </header>

      <div className={s.timeline}>
        <Clock time={item?.time ?? arrivals[2].time} />
        <ol aria-label="Inbox timeline">
          {[...arrivals.map((entry) => entry.time), 'Coaching note'].map((step, i) => (
            <li
              key={step}
              aria-current={i === index ? 'step' : undefined}
              data-complete={i < index}
            >
              <span>
                {i < index ? (
                  <Check size={16} aria-label="Reviewed" />
                ) : i === arrivals.length ? (
                  <NotebookPen size={16} aria-hidden />
                ) : (
                  i + 1
                )}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
      {item ? (
        <section className={s.desk} aria-label="Shift exercise">
          <div className={s.thread}>
            <div className={s.identity}>
              <span>Maya Chen · Referral desk</span>
              <span>
                Message {index + 1} of {arrivals.length}
              </span>
            </div>
            <div className={s.sent}>
              <Hospital size={23} aria-hidden />
              <div>
                <strong>
                  Willow Clinic · <span>{requestName(currentRef)}</span>
                </strong>
                <p>Please send us your written report so we can follow up with Maya.</p>
              </div>
            </div>
            {index > 0 && (
              <details className={s.history}>
                <summary>Earlier decisions this shift</summary>
                {score(choices.slice(0, index)).map((row) => (
                  <p key={row.document.id}>
                    <b>
                      {row.document.time} · {row.document.document}
                    </b>{' '}
                    — {actions[row.decision]} ·{' '}
                    {row.supported ? 'Supported' : 'Corrected before continuing'}
                  </p>
                ))}
              </details>
            )}
            <div className={s.received}>
              <Stethoscope size={23} aria-hidden />
              <div>
                <strong>Cedar · {item.time}</strong>
                <h2 id="arrival" tabIndex={-1}>
                  {item.document}
                </h2>
                <p>{messages[item.id]}</p>
                <b>{requestName(item.reference)}</b>
              </div>
            </div>
          </div>
          <div className={s.inbox}>
            {result ? (
              <section className={s.feedback} aria-labelledby="feedback">
                <p className={s.label}>Your coach</p>
                <h3 id="feedback" tabIndex={-1}>
                  {result.supported ? 'Supported' : 'Correction needed'} · {result.queue}
                </h3>
                <p>{result.next}</p>
                <p>{result.rationale}</p>
                <Handoff document={item} />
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
                <h3>Take the desk. What should the next shift see?</h3>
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
                  Try three messages and a new referral, then choose how to train your team. Nothing
                  is sent.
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
      <TechnicalReplay key={index} document={item ?? arrivals[2]} />
    </article>
  );
}
