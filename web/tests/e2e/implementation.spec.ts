import { existsSync } from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const git = 'https://github.com/SafetyMP/Asclepius/blob/main/';

for (const width of [320, 1280]) {
  test(`Explore browser functions and local contracts at ${width}px @smoke`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const requests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/') || req.method() !== 'GET') requests.push(req.url());
    });
    await page.goto(base + '/');
    const click = (name: string) => page.getByRole('button', { name, exact: true }).press('Enter');
    const lab = page.getByRole('region', { name: 'Technical' });
    const explorer = lab.getByRole('region', { name: 'Implementation explorer' });
    await expect(explorer).toHaveCount(0);
    await click('Technical · Test the filing rule');
    await lab.getByLabel('Request on the message').selectOption('other');
    await expect(explorer).toHaveCount(0);
    await click('Explore codebase');
    const area = explorer.getByLabel('Component');
    await expect(area).toBeInViewport();
    const sample = explorer.getByRole('combobox').nth(1);
    const result = explorer.getByRole('status');
    const components = await area
      .locator('option')
      .evaluateAll((opts) => opts.map((opt) => opt.getAttribute('value')));
    expect(components).toEqual([
      'records',
      'validation',
      'search',
      'policy',
      'cohorts',
      'api',
      'storage',
      'audit',
      'rules',
      'training',
      'cli',
      'delivery',
    ]);
    for (const component of components) {
      if (!component) throw new Error('Unnamed component');
      await area.selectOption(component);
      const count = await sample.locator('option').count();
      expect(count).toBeGreaterThanOrEqual(3);
      if (component === 'records') expect(count).toBe(18);
      const outputs = new Set<string>();
      for (let i = 0; i < count; i++) {
        await sample.selectOption({ index: i });
        await expect(result).toContainText(
          ['records', 'validation', 'search', 'policy', 'cohorts'].includes(component)
            ? 'Computed in this browser'
            : 'Expected behavior · example only',
        );
        outputs.add(await result.innerText());
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
      }
      expect(outputs.size).toBe(count);
      await expect(explorer.getByRole('term')).toHaveText(['Source', 'Tests']);
      for (const source of await explorer.getByRole('link').all()) {
        const href = await source.getAttribute('href');
        expect(href?.startsWith(git)).toBe(true);
        expect(existsSync(path.resolve(process.cwd(), '..', href?.slice(git.length) ?? ''))).toBe(
          true,
        );
        await expect(source).toHaveAttribute('target', '_blank');
        await expect(source).toHaveAttribute('rel', 'noopener noreferrer');
      }
      if (component === 'records' || component === 'storage')
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    await area.selectOption('validation');
    await expect(result).toContainText('No issues');
    await sample.selectOption({ index: 2 });
    await expect(result).toContainText('Patient must have at least one identifier or name');
    await area.selectOption('policy');
    await expect(result).toContainText('can() = true');
    await sample.selectOption({ index: 1 });
    await expect(result).toContainText('can() = false');
    await area.selectOption('search');
    await sample.selectOption({ index: 3 });
    await expect(result).toContainText('referral-maya · 1 shown of 2 matches');
    await area.selectOption('cohorts');
    await sample.selectOption({ index: 1 });
    await expect(result).toContainText('6/7 shared packets');
    await expect(result).toContainText('miss rate is unknown');
    await click('Back to filing rule');
    await expect(lab.getByRole('status')).toContainText('filing.handoff.other');
    await click('Return to shift');
    await expect(lab.getByRole('link')).toHaveCount(0);
    await expect(page.locator('#arrival')).toHaveText('Coordination handoff');
    expect(requests).toEqual([]);
  });
}
