import Link from 'next/link';
import s from './training-tools.module.css';

const tools = [
  [
    '/referral-review/',
    'Compare two letters',
    'Working exercise',
    'Inspect two reports for the same person and trace which request each cites.',
  ],
  [
    '/referral-training/',
    'Practice seven cases',
    'Working exercise',
    'Choose the queue action, owner and evidence. Try one letter with feedback before scoring.',
  ],
  [
    '/referral-training/compare/',
    'Compare training groups',
    'Illustrative groups',
    'Run the scoring rubric on fictional attempts. Explore ties, missing answers and unequal groups.',
  ],
  [
    '/referral-review/#pilot-title',
    'Plan a supervised trial',
    'Estimate only',
    'Adjust setup time and minutes saved per learner. Actual staff time and learning gains remain unmeasured.',
  ],
  [
    '/workspace/',
    'Inspect records and validation',
    'Teaching subset',
    'Trace a local copy from record to queue. The validator checks selected rules and cannot establish delivery.',
  ],
] as const;

export function TrainingTools() {
  return (
    <aside aria-label="More training tools" className={s.tools}>
      <details>
        <summary>More training tools</summary>
        <p>Each opens a separate exercise in a new tab. Your answers stay in this tab.</p>
        <ul>
          {tools.map(([href, title, status, description]) => (
            <li key={href}>
              <Link href={href} target="_blank" rel="noopener noreferrer" prefetch={false}>
                {title}
              </Link>
              <span>{status}</span>
              <p>{description}</p>
            </li>
          ))}
        </ul>
        <p>
          <strong>What still needs testing?</strong> Try fresh cases a week later. Check whether
          early closures and repeat calls both improve before reducing supervision. This app has no
          live clinical connection.
        </p>
      </details>
    </aside>
  );
}
