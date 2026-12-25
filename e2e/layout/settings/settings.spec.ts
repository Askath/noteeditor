import { _electron as electron, type Page } from '@playwright/test';
import { expect, test } from '../../fixtures';
import { EditorPage } from '../../pages/editor-page';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

async function openSettings(window: Page) {
  const sidebar = window.getByRole('button', { name: 'Toggle sidebar' });
  if ((await sidebar.getAttribute('aria-expanded')) === 'false') await sidebar.click();
  const settings = new EditorPage(window).settings;
  await settings.click();
  const dialog = window.getByRole('dialog', { name: 'Settings', exact: true });
  await expect(dialog.getByRole('button', { name: 'Font', exact: true })).toBeFocused();
  return { dialog, settings };
}

test('applies editor typography, keeps undo history, and restores preferences on launch', async ({
  dataDir,
}, testInfo) => {
  const launch = () => electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
  let app = await launch();
  try {
    let window = await app.firstWindow();
    const editor = new EditorPage(window).editor;
    const preview = window.getByRole('region', { name: 'Markdown preview' });
    await editor.fill('Draft note');
    await expect(preview).toContainText('Draft note');
    const originalPreviewFont = await preview.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.fontFamily, style.fontSize];
    });
    const { dialog, settings } = await openSettings(window);
    await expectNoAccessibilityViolations(window);
    await window.screenshot({ path: testInfo.outputPath('editor-settings.png') });
    await dialog.getByRole('button', { name: 'Theme', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Theme', exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Font', exact: true }).click();
    const family = dialog.getByLabel('Font family');
    const installed = family
      .locator('option')
      .filter({ hasText: /^[A-Za-z ]+$/ })
      .filter({ hasNotText: /^(Default|Menlo|Consolas|Courier New)$/ })
      .first();
    const name = await installed.innerText();
    const expectedFont = new RegExp(name);
    await family.selectOption({ label: name });
    await dialog.getByLabel('Font size').fill('24');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(settings).toBeFocused();
    await expect(editor).toHaveCSS('font-size', '24px');
    await expect(editor).toHaveCSS('font-family', expectedFont);
    await expect(editor).toContainText('Draft note');
    await expect(preview).toHaveCSS('font-family', originalPreviewFont[0]);
    await expect(preview).toHaveCSS('font-size', originalPreviewFont[1]);
    await editor.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z');
    await expect(editor).toBeEmpty();
    await app.close();

    app = await launch();
    window = await app.firstWindow();
    await expect(new EditorPage(window).editor).toHaveCSS('font-size', '24px');
    await expect(new EditorPage(window).editor).toHaveCSS('font-family', expectedFont);
    const reopened = await openSettings(window);
    await expect(reopened.dialog.getByLabel('Font family')).toHaveValue(name);
    await expect(reopened.dialog.getByLabel('Font size')).toHaveValue('24');
    await reopened.dialog.getByLabel('Font size').fill('18');
    await reopened.dialog.getByLabel('Font size').press('Escape');
    await expect(reopened.settings).toBeFocused();
    await expect(new EditorPage(window).editor).toHaveCSS('font-size', '24px');
  } finally {
    await app.close();
  }
});

test('switches application themes and retains the draft', async ({
  window,
  editorPage,
}, testInfo) => {
  await editorPage.editor.fill('# Reading\n\nSome **Markdown** and `code`.');
  for (const [label, id] of [
    ['Notebooks Light', 'light'],
    ['Notebooks Dark', 'dark'],
  ]) {
    const { dialog } = await openSettings(window);
    await dialog.getByRole('button', { name: 'Theme', exact: true }).click();
    await dialog.getByRole('radio', { name: new RegExp(label) }).check();
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(window.locator('html')).toHaveAttribute('data-theme', id);
    await expect(editorPage.editor).toContainText('Reading');
    await expectNoAccessibilityViolations(window);
    await window.screenshot({ path: testInfo.outputPath(id + '.png') });
  }
});

test('toolbar toggles theme and settings reflects the saved selection', async ({
  window,
  editorPage,
}, testInfo) => {
  await editorPage.editor.fill('Unsaved toolbar draft');
  const toggle = window.getByRole('button', { name: 'Dark mode', exact: true });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(window.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(editorPage.editor).toContainText('Unsaved toolbar draft');
  const { dialog } = await openSettings(window);
  await dialog.getByRole('button', { name: 'Theme', exact: true }).click();
  await expect(dialog.getByRole('radio', { name: /Notebooks Light/ })).toBeChecked();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('toolbar-theme.png') });
});

test('distinguishes hovered, selected and focused Settings pages in both themes', async ({
  window,
}) => {
  test.slow(); // Check all four pages with keyboard and pointer in each theme.
  for (const theme of ['dark', 'light']) {
    await expect(window.locator('html')).toHaveAttribute('data-theme', theme);
    const { dialog } = await openSettings(window);
    const pages = dialog.getByRole('group', { name: 'Settings pages' });
    const [font, appearance, css, shortcuts] = ['Font', 'Theme', 'Custom CSS', 'Shortcuts'].map(
      (name) => pages.getByRole('button', { name, exact: true }),
    );
    for (const [selected, other, key] of [
      [font, appearance, 'Tab'],
      [appearance, css, 'Tab'],
      [css, shortcuts, 'Tab'],
      [shortcuts, css, 'Shift+Tab'],
    ] as const) {
      await expect(selected).toHaveAttribute('aria-pressed', 'true');
      await expect(other).toHaveAttribute('aria-pressed', 'false');
      await selected.hover();
      const idleText = await other.evaluate((el) => getComputedStyle(el).color);
      await expect(selected).not.toHaveCSS('color', idleText);
      await expect(selected).toHaveCSS('text-decoration-line', 'none');
      const selectedColor = await selected.evaluate((el) => getComputedStyle(el).backgroundColor);
      const idle = await other.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(selectedColor).not.toBe(idle);
      await other.hover();
      await expect(other).toHaveCSS('cursor', 'pointer');
      await expect(other).not.toHaveCSS('background-color', idle);
      await expect(other).not.toHaveCSS('background-color', selectedColor);
      await selected.press(key);
      await expect(other).toBeFocused();
      await expect(other).toHaveCSS('outline-width', '2px');
      await other.press('Enter');
      await expect(other).toHaveAttribute('aria-pressed', 'true');
      await expect(selected).toHaveAttribute('aria-pressed', 'false');
    }
    await expectNoAccessibilityViolations(window);
    await window.keyboard.press('Escape');
    if (theme === 'dark') await window.getByRole('button', { name: 'Dark mode' }).click();
  }
});
