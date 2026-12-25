import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('searches and inserts a Markdown command with keyboard and undo', async ({
  window,
  editorPage,
}, testInfo) => {
  const editor = editorPage.editor;
  await editor.click();
  await editor.pressSequentially('/h2');
  const menu = window.locator('.cm-tooltip-autocomplete');
  await expect(menu).toBeVisible();
  await expect(menu.getByText('Heading 2', { exact: true })).toBeVisible();
  await window.screenshot({ path: testInfo.outputPath('autocomplete-dark.png') });
  await expectNoAccessibilityViolations(window);
  await editor.press('Enter');
  await expect(editor).toHaveText('## ');
  await editor.press('ControlOrMeta+z');
  await expect(editor).toContainText('/h2');
  await editor.press('Escape');
  await expect(menu).toBeHidden();
});

test('shows a search placeholder and highlights matching command text', async ({
  window,
  editorPage,
}) => {
  const editor = editorPage.editor;
  await editor.click();
  await editor.pressSequentially('/');
  const placeholder = window.locator('.cm-slash-placeholder');
  await expect(placeholder).toHaveText('Search keyword...');
  await editor.pressSequentially('head');
  await expect(placeholder).toHaveCount(0);
  const menu = window.locator('.cm-tooltip-autocomplete');
  await expect(menu.locator('.cm-completionMatchedText').first()).toHaveText('Head');
  await expectNoAccessibilityViolations(window);
  await editor.press('Escape');
  await expect(menu).toBeHidden();
  await expect(placeholder).toHaveCount(0);
  await window.getByRole('button', { name: 'Dark mode' }).click();
  await editor.fill('');
  await editor.pressSequentially('/head');
  await expect(menu.locator('.cm-completionMatchedText').first()).toHaveText('Head');
  await expectNoAccessibilityViolations(window);
});

test('keeps the insert hint on the empty current line and styles the slash menu', async ({
  window,
  editorPage,
}, testInfo) => {
  const editor = editorPage.editor;
  await editor.click();
  const hint = editor.locator('.cm-insert-hint');
  await expect(hint).toHaveAttribute('data-hint', 'Type / to insert…');
  await expect(editor).toBeEmpty();
  await editor.pressSequentially('Note');
  await expect(hint).toHaveCount(0);
  await editor.press('Enter');
  await expect(hint).toHaveCount(1);
  await editor.press('ArrowUp');
  await expect(hint).toHaveCount(0);
  await editor.press('ArrowDown');
  await expect(hint).toHaveCount(1);
  await window.screenshot({ path: testInfo.outputPath('insert-hint.png') });
  for (const theme of ['dark', 'light']) {
    await editor.pressSequentially('/');
    await expect(hint).toHaveCount(0);
    const menu = window.locator('.cm-tooltip-autocomplete');
    await expect(menu).toBeVisible();
    const list = menu.locator('ul');
    await expect(list).toHaveCSS('font-family', /Open Sans/);
    expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
      true,
    );
    await expect(list).not.toHaveCSS('scrollbar-width', 'none');
    await expect(menu.locator('completion-section').first()).toHaveCSS(
      'border-bottom-width',
      '0px',
    );
    await expect(menu.getByRole('option').first()).toHaveCSS('height', '34px');
    await window.screenshot({ path: testInfo.outputPath(theme + '-menu.png') });
    await expectNoAccessibilityViolations(window);
    await editor.press('Escape');
    await editor.press('Backspace');
    await expect(hint).toHaveCount(1);
    if (theme === 'dark') {
      await window.getByRole('button', { name: 'Dark mode' }).click();
      await editor.focus();
    }
  }
});
