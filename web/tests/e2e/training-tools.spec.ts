import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

for (const width of [390, 1280]) {
  test(`Training tools open real exercises and preserve the shift at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base + '/');
    await page.getByRole('button', { name: 'Keep on call list' }).click();
    const panel = page.getByRole('complementary', { name: 'More training tools' });
    const summary = panel.locator('summary');
    await expect(panel.getByRole('link')).toHaveCount(0);
    await summary.press('Enter');
    await expect(panel.getByRole('link')).toHaveCount(5);
    await expect(panel).toContainText('Estimate only');
    await expect(panel).toContainText('Illustrative groups');
    await expect(panel).toContainText('Teaching subset');
    await expect(panel).toContainText('What still needs testing?');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    for (const [tool, route, expected] of [
      ['Compare two letters', 'referral-review/', 'Maya is waiting to hear from Willow'],
      ['Practice seven cases', 'referral-training/', 'What belongs on the next shift’s list?'],
      [
        'Compare training groups',
        'referral-training/compare/',
        'Which mistake should the next session address?',
      ],
      ['Plan a supervised trial', 'referral-review/#pilot-title', 'Minutes saved per learner'],
      ['Inspect records and validation', 'workspace/', 'Trace Maya’s review note'],
    ]) {
      const link = panel.getByRole('link', { name: tool });
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      const [tab] = await Promise.all([page.waitForEvent('popup'), link.click()]);
      try {
        await expect(tab).toHaveURL(new URL(base + '/' + route, page.url()).href);
        await expect(tab.getByText(expected, { exact: false }).first()).toBeVisible();
      } finally {
        await tab.close();
      }
      await expect(page.locator('#feedback')).toContainText('Supported');
    }
    await summary.press('Enter');
    await page.getByRole('button', { name: 'Next message' }).click();
    await expect(page.locator('[aria-current="step"]')).toContainText('10:24');
  });
}
