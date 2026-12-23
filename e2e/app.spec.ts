import AxeBuilder from '@axe-core/playwright';
import { _electron as electron, expect, test } from '@playwright/test';

test('launches the application without accessibility violations', async () => {
  const app = await electron.launch({ args: ['.'] });

  try {
    const window = await app.firstWindow();
    await expect(window.getByRole('heading', { name: 'Hello, noteeditor' })).toBeVisible();

    const results = await new AxeBuilder({ page: window }).setLegacyMode().analyze();
    expect(results.violations).toEqual([]);
  } finally {
    await app.close();
  }
});
