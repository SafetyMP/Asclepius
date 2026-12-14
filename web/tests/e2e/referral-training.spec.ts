import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

test('fresh referral packets score the route and document separately, then export only choices @smoke', async ({
  page,
}) => {
  await page.goto(base + '/referral-review/');
  await page.getByRole('link', { name: 'Try a fresh referral packet set' }).click();
  await expect(
    page.getByRole('heading', {
      name: 'What belongs on the next shift’s list?',
    }),
  ).toBeVisible();
  await expect(page.getByText(/not for clinical use/i).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review all seven answers' })).toBeDisabled();
  await page.getByText('Try one practice letter first', { exact: true }).click();
  const practice = page.getByRole('region', { name: 'One practice letter' });
  await practice.getByRole('button', { name: 'File the report' }).press('Enter');
  await expect(practice).toContainText('Keep the current follow-up open');
  await expect(practice).toContainText('Referral coordinator');
  await expect(page.getByRole('status')).toContainText('0 of 7 packets answered');
  await expect(page.getByText(/do not clear the current route/i)).toHaveCount(0);
  const responses = [
    ['record-report', 'referring-clinician', 'current-report'], // unsupported: only a question
    ['reconcile-route', 'referral-routing', 'previous-route'],
    ['keep-open', 'coordinator', 'task-only'],
    ['record-report', 'referring-clinician', 'current-report'],
    ['match-first', 'coordinator', 'missing-link'],
    ['already-accounted', 'coordinator', 'already-filed'],
    ['reconcile-route', 'referral-routing', 'decline-not-report'],
  ] as const;
  for (const [i, values] of responses.entries()) {
    const packet = page.getByRole('group', {
      name: `Packet ${i + 1}`,
      exact: true,
    });
    await packet.getByLabel('Queue decision').selectOption(values[0]);
    await packet.getByLabel('Next owner').selectOption(values[1]);
    await packet.getByLabel('Decisive record').selectOption(values[2]);
  }
  await page.getByRole('button', { name: 'Review all seven answers' }).click();
  await expect(page.getByRole('region', { name: 'Review your handoff decisions' })).toContainText(
    '6 of 7',
  );
  await expect(page.getByText('Unsupported report receipts: 1')).toBeVisible();
  await expect(page.getByText(/do not clear the current route/i)).toBeVisible();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download choices' }).click();
  const file = await downloading;
  const path = await file.path();
  expect(path).not.toBeNull();
  const data = JSON.parse(await readFile(path ?? '', 'utf8'));
  expect(data.version).toBe('asclepius-referral-transfer-v1');
  expect(data.responses).toHaveLength(7);
  expect(Object.keys(data.responses[0]).sort()).toEqual(['disposition', 'evidence', 'id', 'owner']);
  const [summary] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download educator summary' }).click(),
  ]);
  const summaryText = await readFile((await summary.path()) ?? '', 'utf8');
  expect(summaryText).toContain('Supported on all three choices: 6 of 7');
  expect(summaryText).toContain('Unsupported report receipts: 1');
  expect(summaryText).not.toMatch(/Willow|v1-question|D-44|ServiceRequest\//);
  await page.setViewportSize({ width: 390, height: 850 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const accessibility = await new AxeBuilder({ page })
    .include('article')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
});
