'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, ArrowLeft, ShieldCheck } from 'lucide-react';
import { TrainingTools } from './training-tools';
import { StudyProvider } from '@/app/referral-review/shift';
import styles from '@/app/referral-review/case.module.css';

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname().replace(/\/$/, '');
  const study = path === '/referral-review';
  return (
    <StudyProvider>
      <div className={styles.studyShell}>
        <header className={styles.masthead}>
          <span className={styles.wordmark}>
            <Activity size={24} aria-hidden /> Asclepius
          </span>
          {path === '' ? (
            <span className={styles.clinic}>Willow Teaching Clinic</span>
          ) : (
            <nav aria-label="Training tools">
              <Link href="/" className={styles.return}>
                <ArrowLeft size={16} aria-hidden /> Back to the shift
              </Link>
              {study ? (
                <>
                  <a href="#pilot-title">Educator worksheet</a>
                  <Link href="/workspace">Technical evidence</Link>
                </>
              ) : (
                <Link href="/referral-review">Compare letters</Link>
              )}
            </nav>
          )}
        </header>
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <TrainingTools />
        <footer className="safety-footer">
          <ShieldCheck size={16} aria-hidden />
          <span>
            <strong>NOT FOR CLINICAL USE</strong> · Fictional teaching records only.
          </span>
        </footer>
      </div>
    </StudyProvider>
  );
}
