import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
for (const width of [320, 1280]) {
  test(`Run Hono with scoped identities and versioned storage at ${width}px @smoke`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    const requests: string[] = [];
    page.on('request', (req) => {
      if (req.method() !== 'GET' || req.url().includes('/Patient')) requests.push(req.url());
    });
    await page.goto(base + '/');
    const press = (name: string) => page.getByRole('button', { name, exact: true }).press('Enter');
    const api = page.getByRole('region', { name: 'Patient API sandbox' });
    const status = api.getByRole('status');
    const identity = api.getByLabel('Identity preset');
    const draft = api.getByLabel('Write or validate');
    const check = async (action: string, code: number, message?: string) => {
      await press(action);
      await expect(status).toContainText('HTTP ' + code);
      if (message) await expect(status).toContainText(message);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    };
    await press('Technical · Test the filing rule');
    await page.getByLabel('Request on the message').selectOption('other');
    await press('Try patient API');
    await expect(identity).toBeInViewport();
    await check('Create patient', 201, 'Reed · version 1');
    await expect(status).toContainText('ETag W/"1"');
    await expect(draft).toHaveValue('changed');
    await check('Create patient', 409, 'already exists');
    await check('Update patient', 200, 'Reyes · version 2');
    await expect(status).toContainText('ETag W/"2"');
    await check('View history', 200, 'Instance history');
    await expect(api.locator('span').filter({ hasText: 'ETag' })).toHaveText([
      'Reyes · ETag W/"2"',
      'Reed · ETag W/"1"',
    ]);
    await api.locator('summary').press('Enter');
    await expect(api.locator('pre')).toContainText('"type": "history"');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await api.locator('summary').press('Enter');
    await check('Read version 1', 200, 'Reed · version 1');
    await check('Read current', 200, 'Reyes · version 2');
    await draft.selectOption('invalid');
    await check('Validate draft', 200, 'Patient must have at least one identifier or name');
    await check('Update patient', 422, 'Profile validation failed');
    await check('Read current', 200, 'Reyes · version 2');
    await identity.selectOption('reader');
    await expect(status).not.toContainText('Reyes');
    await check('Read current', 200, 'Reyes');
    await check('Soft delete', 403, 'Insufficient scope');
    await identity.selectOption('other');
    await check('Read current', 403, 'Insufficient scope');
    await check('Search patients', 200, '0 visible');
    await identity.selectOption('guest');
    await check('Read current', 401, 'OperationOutcome');
    await identity.selectOption('editor');
    await check('Search patients', 200, '1 visible');
    await press('Explore codebase');
    await expect(page.getByLabel('Component')).toBeVisible();
    await press('Try patient API');
    await check('Soft delete', 204, 'Current record removed');
    await check('Read current', 404, 'not found');
    await check('View history', 200, 'Instance history');
    await check('Read version 1', 200, 'Reed · version 1');
    await draft.selectOption('original');
    await check('Create patient', 201, 'Reed · version 3');
    await press('Reset sandbox');
    await check('Read current', 404);
    await check('Update patient', 201, 'Reed · version 1');
    await press('Back to filing rule');
    await expect(page.getByLabel('Request on the message')).toHaveValue('other');
    await press('Return to shift');
    await expect(api).toHaveCount(0);
    await expect(page.locator('#arrival')).toHaveText('Coordination handoff');
    await press('Technical · Test the filing rule');
    await press('Try patient API');
    await check('Read current', 404);
    expect(requests).toEqual([]);
  });
}

test('Technical shortcuts open their tools from the evidence workspace', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const [label, region, hash] of [
    ['Try patient API', 'Patient API sandbox', 'lifecycle'],
    ['Explore codebase', 'Implementation explorer', 'implementation'],
  ] as const) {
    await page.goto(base + '/workspace/');
    await page.getByRole('link', { name: label }).press('Enter');
    await expect(page.getByRole('region', { name: region })).toBeVisible();
    await expect(page).toHaveURL(new RegExp('/#' + hash + '$'));
    await page.reload();
    await expect(page.getByRole('region', { name: region })).toBeVisible();
    await page.getByRole('button', { name: 'Return to shift' }).click();
    expect(new URL(page.url()).hash).toBe('');
  }
});
