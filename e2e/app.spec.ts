import AxeBuilder from '@axe-core/playwright';
import { _electron as electron, expect, test } from '@playwright/test';

test('launches the application without accessibility violations', async () => {
  const app = await electron.launch({ args: ['.'] });

  try {
    const window = await app.firstWindow();
    await expect(window.getByRole('heading', { name: 'Noteeditor', level: 1 })).toBeVisible();
    const editor = window.getByRole('textbox', { name: 'Markdown editor' });
    await expect(editor).toBeVisible();
    await editor.fill('# A note');
    await expect(editor).toContainText('# A note');

    const results = await new AxeBuilder({ page: window }).setLegacyMode().analyze();
    expect(results.violations).toEqual([]);
  } finally {
    await app.close();
  }
});
