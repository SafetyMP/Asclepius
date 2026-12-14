import Link from 'next/link';
import { pageMetadata } from '@/lib/site-metadata';
import { Comparison } from './comparison';
import paper from '../../referral-review/case.module.css';
import styles from './compare.module.css';

export const metadata = pageMetadata(
  'referral-training/compare/',
  'Educator comparison · Asclepius',
  'Compare two fictional referral intake groups on the same packets. Separate premature filing from missed reports. Not for clinical use.',
);

export default function ComparisonPage() {
  return (
    <article className={paper.sheet + ' ' + styles.review}>
      <header>
        <p className={paper.documentLabel}>Education lead · Fictional training review</p>
        <h1>Which mistake should the next session address?</h1>
        <p>
          One group used a desk guide. The other practiced with Maya’s walkthrough.
          Two groups can earn the same score while one files too early and the other
          overlooks a report. You have one coaching session before intake duties rotate.
        </p>
      </header>
      <Comparison />
      <footer>
        <strong>Not for clinical use.</strong> These are scripted examples. No learner data is
        collected. A small practice set cannot establish that one teaching method works better.
        <p>
          <Link href="/referral-training">Try the seven packets</Link> ·{' '}
          <a href="https://github.com/SafetyMP/Asclepius/blob/main/docs/training/REFERRAL_TRANSFER.md#compare-two-groups">
            Compare choices files locally
          </a>
        </p>
      </footer>
    </article>
  );
}
