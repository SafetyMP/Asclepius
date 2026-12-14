import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const track = 'Keep on call list';
const file = 'Log report received';

for (const width of [320, 390, 1280]) {
  test(`shift consequences and mentor comparison at ${width}px @smoke`, async ({ page }) => {
    const calls: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/')) calls.push(r.url());
    });
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + '/');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const noOverflow = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    const access = async () =>
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'When can you stop calling Cedar?',
    );
    await expect(page.locator('#arrival')).toHaveText('Coordination handoff');
    const checkNarrative = async () => {
      await expect(page.locator('main')).not.toContainText(/ServiceRequest\/|C16|C24|C40/);
    };
    await expect(page.getByText(/a report from Cedar’s specialists/)).toBeVisible();
    await expect(page.getByText('Maya’s November 13 referral', { exact: true })).toHaveCount(2);
    await checkNarrative();
    if (width >= 390) await expect(button(track)).toBeInViewport({ ratio: 1 });
    await noOverflow();
    await access();
    await button(file).press('Enter');
    await expect(page.locator('#feedback')).toBeFocused();
    await expect(page.getByRole('region', { name: /Correction needed/ })).toContainText('reopen');
    await button('Correct list and continue').press('Enter');
    await expect(page.locator('#arrival')).toBeFocused();
    await expect(page.locator('[aria-current="step"]')).toContainText('10:24');
    await page.getByText('Earlier decisions this shift').click();
    await expect(page.getByText(/Corrected before continuing/)).toBeVisible();
    await page.getByText('Earlier decisions this shift').click();
    await expect(page.getByText('Maya’s earlier referral', { exact: true })).toBeVisible();
    await expect(page.getByText('Maya’s November 13 referral', { exact: true })).toBeVisible();
    await checkNarrative();
    await button(track).press('Enter');
    await expect(page.locator('#feedback')).toContainText('Supported');
    await button('Next message').press('Enter');
    await expect(page.getByText(/did not attend the appointment/)).toBeVisible();
    await expect(page.getByText('Maya’s November 13 referral', { exact: true })).toHaveCount(2);
    await checkNarrative();
    await button(track).press('Enter');
    await expect(page.getByRole('region', { name: /Correction needed/ })).toContainText(
      'already on file',
    );
    await noOverflow();
    await button('See coaching note').press('Enter');
    await expect(page.getByText(/10:24.*Maya’s earlier referral/)).toBeVisible();
    await checkNarrative();
    await expect(page.locator('[aria-current="step"]')).toContainText('Coaching note');
    const counts = (name: string) => page.getByRole('row', { name }).getByRole('cell');
    await expect(counts('Your shift')).toHaveText(['1 of 2', '1 of 1']);
    await expect(counts('File every message')).toHaveText(['2 of 2', '0 of 1']);
    await expect(counts('Wait for a completed visit')).toHaveText(['0 of 2', '1 of 1']);
    await expect(page.getByText(/Rehearse matching/)).toContainText('Practice recognizing');
    await noOverflow();
    await access();
    await button('Replay shift').press('Enter');
    await expect(page.locator('#arrival')).toHaveText('Coordination handoff');
    await expect(page.getByRole('table')).toHaveCount(0);
    for (const decision of [track, track, file]) {
      await button(decision).click();
      await expect(page.locator('#feedback')).toContainText('Supported');
      await button(decision === file ? 'See coaching note' : 'Next message').click();
    }
    await expect(counts('Your shift')).toHaveText(['0 of 2', '0 of 1']);
    await expect(page.getByText(/The request stayed visible/)).toBeVisible();
    await page.getByRole('link', { name: 'Estimate onboarding time' }).click();
    await expect(page.getByRole('slider', { name: 'Minutes saved per learner' })).toBeVisible();
    await page.getByRole('link', { name: 'Asclepius', exact: true }).click();
    await expect(counts('Your shift')).toHaveText(['0 of 2', '0 of 1']);
    await page.reload();
    await expect(button(track)).toBeVisible();
    expect(calls).toEqual([]);
  });
}

test('each of the eight filing sequences preserves the original choices after correction', async ({
  page,
}) => {
  await page.goto(base + '/');
  const choose = (name: string) => page.getByRole('button', { name, exact: true }).click();
  for (const notice of [track, file]) {
    for (const earlier of [track, file]) {
      for (const current of [track, file]) {
        for (const decision of [notice, earlier]) {
          await choose(decision);
          await choose(decision === file ? 'Correct list and continue' : 'Next message');
        }
        await choose(current);
        await choose('See coaching note');
        const early = [notice, earlier].filter((d) => d === file).length;
        const missed = current === track ? 1 : 0;
        await expect(page.getByRole('row', { name: 'Your shift' }).getByRole('cell')).toHaveText([
          `${early} of 2`,
          `${missed} of 1`,
        ]);
        await expect(page.getByText(/Rehearse matching/)).toHaveCount(early ? 1 : 0);
        await expect(page.getByText(/Practice recognizing/)).toHaveCount(missed);
        await choose('Replay shift');
      }
    }
  }
});
