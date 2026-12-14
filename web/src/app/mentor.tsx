'use client';

import { useState } from 'react';
import { ArrowRight, MailOpen } from 'lucide-react';
import { filing } from '@/lib/filing.generated';
import s from './mentor.module.css';

const options = {
  mentor: {
    title: 'Keep the walkthrough',
    learner: 30,
    mentor: 20,
    setup: 0,
    next: 'Stay alongside the next coordinator. Have them point out the request, report and next owner before you confirm the entry.',
  },
  guide: {
    title: 'Try a one-page guide',
    learner: 25,
    mentor: 15,
    setup: 2,
    next: 'Give new hires a checklist instead of part of the walkthrough. Keep it if they use less mentor time and neither type of error rises.',
  },
  pilot: {
    title: 'Pilot interactive training',
    learner: 25,
    mentor: 10,
    setup: 6,
    next: 'Give the guide and interactive groups equal practice time. A week later, have a reviewer score fresh letters without knowing who used which method.',
  },
};
export const walkthroughMinutes = options.mentor.mentor;
type Plan = keyof typeof options;
type Time = { learner: number; mentor: number; setup: number };
const hour = (minutes: number) =>
  (Math.abs(minutes) / 60).toLocaleString('en-US', { maximumFractionDigits: 2 });
const staffHours = (minutes: number) =>
  hour(minutes) + (Math.abs(minutes) === 60 ? ' staff hour ' : ' staff hours ');
type Result = { match: boolean; action: boolean; received: boolean };

function coaching(rows: Result[]) {
  const concerns = [];
  if (rows.some((r) => !r.received && !r.action))
    concerns.push('Closing the request early could hide Nora’s missing reply.');
  if (rows.some((r) => r.received && !r.action))
    concerns.push('The next shift could call Harbor again for a letter already on file.');
  if (rows.some((r) => !r.match))
    concerns.push('Matching the wrong date could send the letter to the wrong request.');
  return concerns.length
    ? 'Review the first attempt. ' +
        concerns.join(' ') +
        ' Keep mentor checks in place during any trial, even after a successful retry.'
    : 'Both letters were handled correctly on the first try. One case is too little evidence to cut supervision.';
}

function PlanReview({ first }: { first: Result[] }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [cohort, setCohort] = useState(24);
  const [times, setTimes] = useState<Record<Plan, Time>>(options);
  const baseline = options.mentor.learner + options.mentor.mentor;
  const inputs = times[plan ?? 'mentor'];
  const delta = baseline - inputs.learner - inputs.mentor;
  const today = baseline * cohort;
  const learning = (inputs.learner + inputs.mentor) * cohort;
  const setup = inputs.setup * 60;
  const minutes = today - learning - setup;
  const scale = Math.max(today, learning + setup);
  const guide = (times.guide.learner + times.guide.mentor) * cohort + times.guide.setup * 60;
  const vsGuide = learning + setup - guide;
  return (
    <section className={s.plan} aria-label="Supervisor decision">
      <p className={s.eyebrow}>Supervisor · Next intake</p>
      <h3>How should the next team learn?</h3>
      <p>{coaching(first)}</p>
      <div className={s.options} role="group" aria-label="Training approach">
        {(Object.keys(options) as Plan[]).map((id) => (
          <button type="button" key={id} aria-pressed={id === plan} onClick={() => setPlan(id)}>
            {options[id].title}
          </button>
        ))}
      </div>
      {plan && (
        <>
          <p>{options[plan].next}</p>
          <p className={s.baseline}>
            Illustrative comparison with today’s walkthrough. Each learner spends 30 minutes and
            their mentor spends {walkthroughMinutes}. Adjust the proposed plan below.
          </p>
          <div className={s.controls}>
            <label>
              Learners per year <b>{cohort}</b>
              <input
                type="range"
                min={1}
                max={120}
                value={cohort}
                aria-label="Learners per year"
                onChange={(e) => setCohort(e.currentTarget.valueAsNumber)}
              />
            </label>
            {(
              [
                ['learner', 'Learner minutes', 60],
                ['mentor', 'Mentor minutes', 60],
                ['setup', 'Setup hours', 40],
              ] as const
            ).map(([id, label, max]) => (
              <label key={id}>
                {label} <b>{inputs[id]}</b>
                <input
                  type="range"
                  min={0}
                  max={max}
                  step={1}
                  value={inputs[id]}
                  aria-label={label}
                  onChange={(e) =>
                    setTimes({
                      ...times,
                      [plan]: { ...inputs, [id]: e.currentTarget.valueAsNumber },
                    })
                  }
                />
              </label>
            ))}
          </div>
          <div className={s.net} role="status" aria-live="polite">
            <strong>
              {minutes === 0
                ? 'Break-even in year one'
                : staffHours(minutes) + (minutes > 0 ? 'freed' : 'added') + ' in year one'}
            </strong>

            <div className={s.budget}>
              {(
                [
                  ['Today', today, 0],
                  ['Proposed', learning, setup],
                ] as const
              ).map(([label, sessions, prep]) => (
                <div className={s.row} key={label}>
                  <span>{label}</span>
                  <div className={s.track} aria-hidden="true">
                    <span style={{ width: (100 * sessions) / scale + '%' }} />
                    <span style={{ width: (100 * prep) / scale + '%' }} />
                  </div>
                  <b>{hour(sessions + prep)} h</b>
                </div>
              ))}
              <div className={s.key}>
                <span>Session time · {hour(learning)} h</span>
                <span>Setup · {inputs.setup} h</span>
              </div>
            </div>
            <p>
              {delta > 0
                ? inputs.setup
                  ? 'Break-even at ' + Math.ceil((inputs.setup * 60) / delta) + ' learners.'
                  : 'No setup time to recover.'
                : minutes === 0
                  ? 'The plans take the same total time.'
                  : 'More learners cannot recover this extra time.'}
            </p>
            {plan === 'pilot' && (
              <p>
                {vsGuide === 0
                  ? 'The one-page guide takes the same staff time.'
                  : 'The one-page guide takes ' +
                    staffHours(vsGuide) +
                    (vsGuide > 0 ? 'less' : 'more') +
                    ' than this pilot.'}{' '}
                If the guide matches both error rates in less time, keep the guide.
              </p>
            )}
          </div>
          <p className={s.measure}>
            <strong>What to measure.</strong> Willow’s training lead should compare each method with
            today’s walkthrough. Count early closures and unnecessary repeat calls separately on the
            same unseen cases. Record mentor minutes too. No learning benefit has been measured.
          </p>
        </>
      )}
      <a
        className={s.caseLink}
        href="https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/asclepius.md"
        target="_blank"
        rel="noopener noreferrer"
      >
        SafetyMP · Why a shorter call list can hide a missed referral (opens in a new tab)
      </a>
    </section>
  );
}

type Pick = { match?: string; action?: string };
type Scenario = {
  person: string;
  current: string;
  older: string;
  letters: { request: string; text: string }[];
};
function freshCase(): Scenario {
  const older = 'February 8',
    current = 'February 18';
  const letters = [
    {
      request: older,
      text: 'Signed report from Harbor Clinic. Nora attended the appointment. We have sent the summary to your office.',
    },
    {
      request: current,
      text: 'Signed report from Harbor Clinic. Nora did not attend the appointment. We are returning this letter for your review.',
    },
  ];
  if (Math.random() < 0.5) letters.reverse();
  return { person: 'Nora Bell', current, older, letters };
}

function focus(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

export function Mentor() {
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [first, setFirst] = useState<Pick[] | null>(null);
  const [submitted, setSubmitted] = useState(false);
  if (!scenario)
    return (
      <div className={s.invite}>
        <h3>Can you do it without a coach?</h3>
        <p>
          A shorter call list could mean a reply went missing. Try two letters without hints before
          deciding whether a guide or this exercise could replace some mentor time.
        </p>
        <button
          type="button"
          onClick={() => {
            setScenario(freshCase());
            focus('new-case');
          }}
        >
          Try a new referral <ArrowRight size={18} />
        </button>
      </div>
    );

  function evaluate(answers: Pick[], exam: Scenario) {
    const rows = exam.letters.map(({ request }, index) => {
      const choice = answers[index];
      const received = filing.consultant[request === exam.current ? 'current' : 'other'].receipt;
      return {
        match: choice?.match === request,
        action: choice?.action === (received ? 'received' : 'track'),
        received,
      };
    });
    return {
      rows,
      match: rows.filter((r) => r.match).length,
      action: rows.filter((r) => r.action).length,
    };
  }
  const initial = first && evaluate(first, scenario);
  const current = evaluate(picks, scenario);
  const done = scenario.letters.every((_, i) => picks[i]?.action && picks[i]?.match);
  return (
    <section className={s.exercise} aria-labelledby="new-case">
      <p className={s.eyebrow}>
        Second referral · {first ? 'Practice after feedback' : 'No hints'}
      </p>
      <h3 tabIndex={-1} id="new-case">
        {scenario.person} · Two letters from Harbor
      </h3>
      <p>
        Willow referred Nora twice. Only the <strong>{scenario.current} request</strong> is still on
        the call list. Review each letter independently against that open request.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!done || submitted) return;
          setFirst(first ?? picks);
          setSubmitted(true);
          focus('new-result');
        }}
      >
        <div className={s.letters}>
          {scenario.letters.map(({ request, text }, index) => (
            <fieldset key={request} disabled={submitted}>
              <legend>Letter {index + 1}</legend>
              <p className={s.date}>
                <MailOpen size={18} aria-hidden /> Referral dated {request}
              </p>
              <p>{text}</p>
              {(
                [
                  [
                    'match',
                    'Which request does it answer?',
                    [
                      ['February 8', scenario.older],
                      ['February 18', scenario.current],
                    ],
                  ],
                  [
                    'action',
                    'For the open request',
                    [
                      ['track', 'Keep on call list'],
                      ['received', 'Record receipt'],
                    ],
                  ],
                ] as const
              ).map(([field, label, choices]) => (
                <label key={field}>
                  {label}
                  <select
                    required
                    value={picks[index]?.[field] ?? ''}
                    onChange={(event) => {
                      const next = picks.slice();
                      next[index] = { ...picks[index], [field]: event.currentTarget.value };
                      setPicks(next);
                    }}
                  >
                    <option value="">Choose…</option>
                    {choices.map(([value, name]) => (
                      <option key={value} value={value}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        {!submitted && (
          <button type="submit" disabled={!done}>
            Review both letters
          </button>
        )}
      </form>
      {initial && submitted && (
        <>
          <section className={s.score} aria-labelledby="new-result">
            <h3 id="new-result" tabIndex={-1}>
              Nora’s handoff
            </h3>
            <p>
              <b>First attempt</b> · {initial.match}/2 requests matched · {initial.action}/2 filing
              decisions supported
            </p>
            {first !== picks && (
              <p>
                <b>Retry</b> · {current.match}/2 requests matched · {current.action}/2 filing
                decisions supported
              </p>
            )}
            {current.rows.map((row, i) => (
              <p key={scenario.letters[i].request}>
                <strong>
                  Letter {i + 1} · {row.match ? 'Request matched' : 'Recheck the date'} ·{' '}
                  {row.action ? 'Filing supported' : 'Change the entry'}
                </strong>
                <br />
                {row.received
                  ? 'The February 18 report goes to Willow’s clinician for follow-up even though the visit fell through.'
                  : 'The February 8 report belongs to the earlier request. On this letter alone, Willow’s coordinator keeps looking for the February 18 reply.'}
              </p>
            ))}
            <button
              type="button"
              onClick={() => {
                setPicks([]);
                setSubmitted(false);
                focus('new-case');
              }}
            >
              Retry these letters
            </button>
          </section>
        </>
      )}
      {initial && (
        <div hidden={!submitted}>
          <PlanReview first={initial.rows} />
        </div>
      )}
    </section>
  );
}
