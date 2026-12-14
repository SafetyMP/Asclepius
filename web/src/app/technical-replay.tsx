'use client';

import { useState } from 'react';
import { filing } from '@/lib/filing.generated';
import { currentRef, mail } from './referral-review/shift';
import s from './mentor.module.css';

export function TechnicalReplay({ document }: { document: (typeof mail)[number] }) {
  const [open, setOpen] = useState(false);
  const initialKind = document.consultant ? 'consultant' : 'handoff';
  const initialLink = document.reference === currentRef ? 'current' : 'other';
  const [kind, setKind] = useState<keyof typeof filing>(initialKind);
  const [link, setLink] = useState<keyof typeof filing.consultant>(initialLink);
  const rule = filing[kind][link];
  function restore() {
    setKind(initialKind);
    setLink(initialLink);
  }
  return (
    <section className={s.technical} aria-label="Technical">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="rule-lab"
        onClick={() => {
          restore();
          setOpen(!open);
        }}
      >
        Technical · Test the filing rule
      </button>
      <div id="rule-lab" hidden={!open}>
        <h2>Which record supports receipt?</h2>
        <p>
          Change a copy of Cedar’s {document.time} message. The shift and coaching decisions stay
          intact.
        </p>
        <div className={s.letters}>
          <label>
            Document type
            <select
              value={kind}
              onChange={(event) =>
                setKind(event.target.value === 'consultant' ? 'consultant' : 'handoff')
              }
            >
              <option value="handoff">Scheduling handoff</option>
              <option value="consultant">Signed consultant report</option>
            </select>
          </label>
          <label>
            Request on the message
            <select
              value={link}
              onChange={(event) => setLink(event.target.value === 'current' ? 'current' : 'other')}
            >
              <option value="current">November 13 referral</option>
              <option value="other">Earlier referral</option>
            </select>
          </label>
        </div>
        <div className={s.net} role="status">
          <strong>{rule.receipt ? 'Receipt supported' : 'Keep tracking'}</strong>
          <p>
            {kind === 'consultant' ? 'Report present' : 'No consultant report'} ·{' '}
            {link === 'current' ? 'Request matches' : 'Different request'}
          </p>
          <p>
            {rule.received === 'review'
              ? 'The clinician receives the report for review.'
              : 'Recording receipt would hide an open item. The coordinator must reopen it.'}{' '}
            {rule.track === 'file'
              ? 'Keeping the call open would duplicate work.'
              : 'The coordinator still owns the call.'}
          </p>
        </div>
        <p className={s.baseline}>
          These are the same four combinations the shift checks with its Lean-generated rule. The
          rule cannot verify authorship or whether a visit occurred.
        </p>
        <div className={s.options}>
          <button type="button" onClick={restore}>
            Restore message
          </button>
          <button
            type="button"
            onClick={(event) => {
              restore();
              setOpen(false);
              event.currentTarget.closest('section')?.querySelector('button')?.focus();
            }}
          >
            Return to shift
          </button>
        </div>
      </div>
    </section>
  );
}
