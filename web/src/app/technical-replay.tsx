'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { filing } from '@/lib/filing.generated';
import { CodeSource } from './code-source';
import { currentRef, priorRef, mail } from './referral-review/shift';
import s from './mentor.module.css';

const Implementation = dynamic(() => import('./implementation'), {
  loading: () => <p style={{ minHeight: '44rem' }}>Loading the implementation examples…</p>,
});

export function TechnicalReplay({ document }: { document: (typeof mail)[number] }) {
  const [open, setOpen] = useState(false);
  const [exploring, setExploring] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (open) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: 'start' });
    }
  }, [open, exploring]);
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
          setExploring(false);
          setOpen(!open);
        }}
      >
        Technical · Test the filing rule
      </button>
      <div id="rule-lab" hidden={!open}>
        <div className={s.exploreHead}>
          <h2 ref={heading} tabIndex={-1}>
            {exploring ? 'Explore the implementation' : 'Which record supports receipt?'}
          </h2>
          <button type="button" onClick={() => setExploring(!exploring)}>
            {exploring ? 'Back to filing rule' : 'Explore codebase'}
          </button>
        </div>
        {exploring && open ? (
          <Implementation />
        ) : (
          <>
            <p>
              Change a copy of Cedar’s {document.time} message. The shift and coaching decisions
              stay intact.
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
                  onChange={(event) =>
                    setLink(event.target.value === 'current' ? 'current' : 'other')
                  }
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
              <div className={s.lookup}>
                <code>
                  filing.{kind}.{link}
                </code>
                <dl>
                  <div>
                    <dt>receipt</dt>
                    <dd>{String(rule.receipt)}</dd>
                  </div>
                  <div>
                    <dt>track</dt>
                    <dd>{rule.track}</dd>
                  </div>
                  <div>
                    <dt>received</dt>
                    <dd>{rule.received}</dd>
                  </div>
                </dl>
              </div>
            </div>
            {open && (
              <div className={s.sources}>
                <h3>
                  <CodeSource>Asclepius on GitHub</CodeSource>{' '}
                  <span>Sources open in a new tab</span>
                </h3>
                <p>
                  <strong>Browser simulation.</strong>{' '}
                  <CodeSource path="web/src/app/referral-review/shift.tsx#L50-L74">
                    shift.tsx · filingRule
                  </CodeSource>{' '}
                  compares the full reference{' '}
                  <code>{link === 'current' ? currentRef : priorRef}</code> with{' '}
                  <CodeSource path="web/src/lib/referral-examples.ts#L127-L151">
                    Maya’s ServiceRequest
                  </CodeSource>
                  . Only a consultant report for that request supports receipt.
                </p>
                <p>
                  <CodeSource path="web/formal/Filing.lean">Filing.lean</CodeSource> generates{' '}
                  <CodeSource path="web/src/lib/filing.generated.ts">
                    filing.generated.ts
                  </CodeSource>
                  . The shift’s <code>queueOutcome</code> reads the selected action’s column.{' '}
                  <CodeSource path="web/tests/e2e/shift-practice.spec.ts">
                    shift-practice.spec.ts
                  </CodeSource>{' '}
                  checks all eight filing sequences.
                </p>
                <p>
                  <strong>Local FHIR teaching API.</strong>{' '}
                  <CodeSource path="src/app.ts#L40-L53">src/app.ts</CodeSource> wires the{' '}
                  <CodeSource path="src/service/validation/service.ts#L9-L37">validator</CodeSource>{' '}
                  that checks the{' '}
                  <CodeSource path="src/domain/fhir/resources/service-request.ts">
                    ServiceRequest schema
                  </CodeSource>
                  . This replay makes no API calls and cannot verify authorship or attendance.
                </p>
              </div>
            )}
          </>
        )}
        <div className={s.options}>
          {!exploring && (
            <button type="button" onClick={restore}>
              Restore message
            </button>
          )}
          <button
            type="button"
            onClick={(event) => {
              restore();
              setExploring(false);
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
