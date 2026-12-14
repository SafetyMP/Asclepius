import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ acceptDownloads: false });
test.beforeEach(async ({ page }) => {
  page.on('download', () => {
    throw new Error('Unexpected download');
  });
});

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
    await expect(page.locator('header a, main a')).toHaveCount(0);
    const checkNarrative = async () => {
      await expect(page.locator('main')).not.toContainText(/ServiceRequest\/|C16|C24|C40/);
    };
    const opening = page.getByText(/You lead Willow Clinic’s referral desk/);
    await expect(opening).toContainText('20 minutes per new hire');
    await expect(opening).toContainText('repeat calls to Cedar’s specialists');
    await expect(page.getByText('Maya’s November 13 referral', { exact: true })).toHaveCount(2);
    await checkNarrative();
    if (width >= 390) await expect(button(track)).toBeInViewport({ ratio: 1 });
    await noOverflow();
    await access();
    await button(file).press('Enter');
    await expect(page.locator('#feedback')).toBeFocused();
    const handoff = page.getByLabel('Maya’s November 13 referral after review');
    await expect(handoff).toContainText('Still needed');
    await expect(handoff).toContainText('Willow’s coordinator');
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
    await expect(handoff).toContainText('Only an earlier report');
    await expect(handoff).toContainText('Willow’s coordinator');
    await button('Next message').press('Enter');
    await expect(page.getByText(/did not attend the appointment/)).toBeVisible();
    await expect(page.getByText('Maya’s November 13 referral', { exact: true })).toHaveCount(2);
    await checkNarrative();
    await button(track).press('Enter');
    await expect(page.getByRole('region', { name: /Correction needed/ })).toContainText(
      'already on file',
    );
    await noOverflow();
    await expect(handoff).toContainText('Did not take place');
    await expect(handoff).toContainText('Sam Rivera, clinician');
    await button('See coaching note').press('Enter');
    await expect(page.getByText(/Sam Rivera now owns/)).toBeVisible();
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
    await expect(page.locator('header a, main a')).toHaveCount(0);
    await expect(page).toHaveURL(new URL(base + '/', page.url()).href);
    await button('Try a new referral').click();
    const letters = page.getByRole('group', { name: /^Letter [12]$/ });
    const chooseLetters = async (first: boolean) => {
      for (const card of await letters.all()) {
        const open = (await card.locator('p').first().innerText()).includes('February 18');
        await card.getByLabel('Which request').selectOption(open ? 'February 18' : 'February 8');
        await card
          .getByLabel('For the open request')
          .selectOption(open || first ? 'received' : 'track');
      }
      await button('Review both letters').click();
    };
    await expect(button('Review both letters')).toBeDisabled();
    await expect(page.getByText('Nora’s handoff')).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Supervisor decision' })).toHaveCount(0);
    await chooseLetters(true);
    await expect(page.getByText(/First attempt · 2.*1\/2 filing/)).toBeVisible();
    await expect(page.getByText(/Keep mentor checks/)).toBeVisible();
    await expect(page.getByText(/Closing the request early/)).toBeVisible();
    const story = page.getByRole('link', { name: /SafetyMP · Why a shorter call list/ });
    await expect(story).toHaveAttribute(
      'href',
      'https://github.com/SafetyMP/SafetyMP/blob/main/docs/lessons/asclepius.md',
    );
    await expect(story).toHaveAttribute('target', '_blank');
    await expect(story).toHaveAttribute('rel', 'noopener noreferrer');
    await button('Keep the walkthrough').click();
    await expect(page.getByText(/same total time/)).toBeVisible();
    await button('Try a one-page guide').click();
    await expect(page.getByText(/2 staff hours freed/)).toBeVisible();
    const budget = page.getByRole('region', { name: 'Supervisor decision' }).getByRole('status');
    await expect(budget).toContainText('Today20 hProposed18 h');
    await button('Retry these letters').click();
    await expect(page.getByRole('region', { name: 'Supervisor decision' })).toHaveCount(0);
    await chooseLetters(false);
    await expect(page.getByText(/Retry · 2.*2\/2 filing/)).toBeVisible();
    await expect(page.getByText(/Keep mentor checks/)).toBeVisible();
    await expect(button('Try a one-page guide')).toHaveAttribute('aria-pressed', 'true');
    await button('Pilot interactive training').click();
    await expect(budget).toContainText('one-page guide takes 2 staff hours less');
    await expect(page.getByText(/Willow’s training lead/)).toContainText('repeat calls separately');
    await expect(page.getByText(/Break-even at 24 learners/)).toBeVisible();
    const mentor = page.getByRole('slider', { name: 'Mentor minutes' });
    for (let i = 0; i < 5; i++) await mentor.press('ArrowRight');
    await expect(page.getByText(/2 staff hours added/)).toBeVisible();
    await expect(budget).toContainText('Today20 hProposed22 h');
    await expect(budget).toContainText('Session time · 16 h');
    await expect(budget).toContainText('Setup · 6 h');
    await expect(budget).toContainText('one-page guide takes 4 staff hours less');
    expect(
      await mentor.evaluate((input) => {
        const amount = input.parentElement?.querySelector('b');
        if (!amount) return false;
        const style = getComputedStyle(input);
        const margin = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        return input.getBoundingClientRect().top - margin > amount.getBoundingClientRect().bottom;
      }),
    ).toBe(true);
    await button('Technical · Test the filing rule').click();
    const lab = page.getByRole('region', { name: 'Technical' });
    await expect(lab.getByRole('status')).toContainText('Receipt supported');
    await expect(lab.getByRole('heading', { level: 2 })).toBeFocused();
    const repository = 'https://github.com/SafetyMP/Asclepius';
    const paths = [
      '',
      'web/src/app/referral-review/shift.tsx#L50-L74',
      'web/src/lib/referral-examples.ts#L127-L151',
      'web/formal/Filing.lean',
      'web/src/lib/filing.generated.ts',
      'web/tests/e2e/shift-practice.spec.ts',
      'src/app.ts#L40-L53',
      'src/service/validation/service.ts#L9-L37',
      'src/domain/fhir/resources/service-request.ts',
    ];
    const sources = lab.getByRole('link');
    await expect(sources).toHaveCount(paths.length);
    for (const [i, path] of paths.entries()) {
      const source = sources.nth(i);
      await expect(source).toHaveAttribute(
        'href',
        path ? repository + '/blob/main/' + path : repository,
      );
      await expect(source).toHaveAttribute('target', '_blank');
      await expect(source).toHaveAttribute('rel', 'noopener noreferrer');
    }
    const row = lab.getByRole('status');
    await expect(row).toContainText('filing.consultant.current');
    await expect(row.locator('dd')).toHaveText(['true', 'file', 'review']);
    await lab.getByLabel('Request on the message').selectOption('other');
    await expect(row).toContainText('filing.consultant.other');
    await expect(row.locator('dd')).toHaveText(['false', 'track', 'reopen']);
    await expect(lab).toContainText('ServiceRequest/earlier-request');
    await expect(lab).toContainText('makes no API calls');
    await lab.getByLabel('Document type').selectOption('handoff');
    await expect(row).toContainText('filing.handoff.other');
    await expect(row.locator('dd')).toHaveText(['false', 'track', 'reopen']);
    await expect(lab.getByRole('status')).toContainText('Keep tracking');
    await button('Restore message').click();
    await expect(lab.getByRole('status')).toContainText('Receipt supported');
    await lab.getByLabel('Document type').selectOption('handoff');
    await expect(lab.getByRole('status')).toContainText('No consultant report');
    await expect(row).toContainText('filing.handoff.current');
    await expect(row.locator('dd')).toHaveText(['false', 'track', 'reopen']);
    await noOverflow();
    await access();
    await button('Return to shift').click();
    await expect(sources).toHaveCount(0);
    await expect(button('Technical · Test the filing rule')).toBeFocused();
    await expect(mentor).toHaveValue('15');
    await expect(page.getByText(/2 staff hours added/)).toBeVisible();
    await expect(page.getByRole('button', { name: /print|download|export/i })).toHaveCount(0);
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

test('bookmarked tools return to a self-contained shift', async ({ page }) => {
  for (const path of [
    'referral-review/',
    'referral-review/#pilot-title',
    'referral-training/',
    'referral-training/compare/',
    'workspace/',
  ]) {
    await page.goto(base + '/' + path);
    if (path.includes('pilot-title')) {
      await expect(page.getByRole('slider', { name: 'Minutes saved per learner' })).toBeVisible();
    }
    await page.getByRole('link', { name: 'Back to the shift' }).click();
    await expect(page.locator('#arrival')).toHaveText('Coordination handoff');
    await expect(page.locator('header a, main a')).toHaveCount(0);
    await page.getByRole('button', { name: track }).click();
    await expect(page.locator('#feedback')).toContainText('Supported');
  }
});
