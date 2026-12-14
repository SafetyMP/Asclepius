import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
test.use({ acceptDownloads: false });
test.beforeEach(async ({ page }) => {
  page.on('download', () => {
    throw new Error('Unexpected download');
  });
});

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

test('educator matches attempts and distinguishes missing opportunities @smoke', async ({
  page,
}) => {
  await page.goto(base + '/referral-review/');
  await page.getByRole('link', { name: 'Compare two training groups' }).click();
  const region = page.getByRole('region', { name: 'Shared packet results' });
  const row = (name: string) => region.getByRole('row').filter({ hasText: name }).getByRole('cell');
  await expect(region).toContainText('Both groups got 12 of 14 right');
  await expect(row('Unsupported receipts')).toHaveText(['2 of 12', '0 of 12']);
  await expect(row('Missed reports')).toHaveText(['0 of 2', '2 of 2']);
  await page.getByRole('button', { name: 'Unequal groups' }).press('Enter');
  await expect(row('Missed reports')).toHaveText(['0 of 2', '2 of 3']);
  await page.getByRole('button', { name: 'Missing reports' }).click();
  await expect(region).toContainText('6 of 7 packets answered by everyone');
  await expect(row('Missed reports')).toHaveText(['No cases', 'No cases']);
  await expect(row('Answered before matching')).toHaveText(['14 of 14', '12 of 14']);
  await page.getByRole('button', { name: 'Review missed reports' }).click();
  await expect(page.getByRole('status')).toContainText('Recover the skipped packet');
  await page.getByRole('button', { name: 'Same score' }).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  await page.getByRole('button', { name: 'Review missed reports' }).click();
  await expect(page.getByRole('status')).toContainText('missed 2 of 2');
  await page.getByRole('button', { name: 'Review early filings' }).click();
  await expect(page.getByRole('status')).toContainText('2 of 12');
  await expect(page.getByRole('button', { name: /download|print|export/i })).toHaveCount(0);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(scan.violations).toEqual([]);
});
