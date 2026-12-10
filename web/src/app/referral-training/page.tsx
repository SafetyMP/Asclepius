import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/site-metadata';
import { TransferExercise } from './transfer-exercise';

export const metadata: Metadata = pageMetadata(
  'referral-training/',
  'Referral transfer exercise · Asclepius',
  'Practice seven synthetic referral intake decisions about matched reports, old routes and missing records. Not for clinical use.',
);

export default function ReferralTrainingPage() {
  return <TransferExercise />;
}
