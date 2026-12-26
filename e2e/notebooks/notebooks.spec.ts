import { expect, test } from '../fixtures';
import { expectNoAccessibilityViolations } from '../utils/accessibility';

test('changes views from commands without replacing the draft', async ({ window, editorPage }) => {
  await editorPage.editor.fill('# Untouched');
  await editorPage.editor.press('ControlOrMeta+k');
  const search = window.getByRole('combobox');
  await expect(search).toHaveValue('> ');
  await search.fill('> preview only');
  await search.press('Enter');
  await expect(editorPage.editor).toBeHidden();
  await expect(window.getByRole('heading', { name: 'Untouched' })).toBeVisible();
  await window.getByRole('button', { name: 'Side-by-side' }).click();
  await expect(editorPage.editor).toContainText('# Untouched');
  await expect(window.getByRole('main').getByText('Unsaved changes')).toBeVisible();
});

test('formats only the selection and undoes in one step', async ({ editorPage, window }) => {
  const editor = editorPage.editor;
  await editor.fill('one two');
  await editor.press('End');
  for (let i = 0; i < 3; i++) await editor.press('Shift+ArrowLeft');
  await window.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(editor).toHaveText('one **two**');
  await editor.press('ControlOrMeta+z');
  await expect(editor).toHaveText('one two');
});

test('disables CSS from the native menu even when the workspace is hidden', async ({
  window,
  app,
  editorPage,
}) => {
  await editorPage.editor.fill('Still here');
  await window.getByRole('button', { name: 'Workspace settings' }).click();
  const dialog = window.getByRole('dialog', { name: 'Settings' });
  await dialog.getByRole('button', { name: 'Custom CSS' }).click();
  await dialog.getByLabel('Workspace stylesheet').fill('main { visibility: hidden; }');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editorPage.editor).toBeHidden();
  await app.evaluate(({ Menu, BrowserWindow }) => {
    const item = Menu.getApplicationMenu()?.getMenuItemById('disable-user-css');
    if (!item) throw new Error('Missing stylesheet recovery command');
    const win = BrowserWindow.getAllWindows()[0];
    item.click(undefined, win, win.webContents);
  });
  await expect(editorPage.editor).toBeVisible();
  await expect(editorPage.editor).toHaveText('Still here');
});

test('favorites a note, filters the list and keeps its ID after collapsing the panels', async ({
  window,
}) => {
  const list = window.getByRole('complementary', { name: 'Project explorer' });
  const target = list.getByRole('button', { name: /Welcome to Feder/ });
  await target.click();
  await window.getByRole('button', { name: 'Favorite', exact: true }).click();
  await window.getByRole('button', { name: /^Favorites/ }).click();
  await expect(list.locator('button[draggable=true]')).toHaveCount(1);
  await expect(target).toHaveAttribute('aria-current', 'true');
  for (const name of [
    'Toggle project explorer',
    'Toggle sidebar',
    'Toggle sidebar',
    'Toggle project explorer',
  ]) {
    await window.getByRole('button', { name }).click();
  }
  await expect(target).toHaveAttribute('aria-current', 'true');
  await expectNoAccessibilityViolations(window);
});

test('resizes both navigation panes from the keyboard', async ({ window }) => {
  for (const name of ['Resize folders', 'Resize note list']) {
    const separator = window.getByRole('separator', { name });
    const initial = Number(await separator.getAttribute('aria-valuenow'));
    await separator.press('ArrowRight');
    await expect(separator).toHaveAttribute('aria-valuenow', String(Math.round(initial + 10)));
  }
});

test('filters commands, restores focus on Escape and runs keyboard and pointer choices', async ({
  editorPage,
  window,
}) => {
  const editor = editorPage.editor;
  await editor.fill('Keep this draft');
  const dialog = window.getByRole('dialog', { name: 'Commands' });
  const input = dialog.getByRole('combobox');
  await editor.press('ControlOrMeta+k');
  await input.fill('> save note');
  await expect(dialog.getByRole('option')).toHaveCount(1);
  await expect(dialog.getByRole('option')).toContainText('Ctrl / ⌘ S');
  await input.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(editorPage.saveDialog).toBeHidden();
  await expect(editor).toBeFocused();
  await editor.press('ControlOrMeta+k');
  await input.fill('> only');
  await input.press('ArrowDown');
  await expect(dialog.getByRole('option', { selected: true })).toContainText('Editor only');
  await input.press('ArrowUp');
  await expect(dialog.getByRole('option', { selected: true })).toContainText('Preview only');
  await input.press('ArrowDown');
  await input.press('Enter');
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  await expect(preview).toBeHidden();
  await editor.press('ControlOrMeta+k');
  await input.fill('> side');
  await dialog.getByRole('option', { name: /Side-by-side view/ }).click();
  await expect(preview).toBeVisible();
  await expect(editor).toContainText('Keep this draft');
});

test('opens formatting at the cursor and reopens it without losing a selection', async ({
  editorPage,
  window,
}) => {
  const editor = editorPage.editor;
  const popup = window.getByRole('toolbar', { name: 'Format selection' });
  const shortcut = 'ControlOrMeta+Shift+F';
  await editor.press(shortcut);
  await expect(popup).toBeVisible();
  const modifier = process.platform === 'darwin' ? '⌘' : 'Alt+';
  await expect(popup.locator('small')).toHaveText(
    [1, 2, 3, 4, 5, 6].map((digit) => modifier + String(digit)),
  );
  await editor.press('1');
  await expect(popup).toBeHidden();
  await window.keyboard.type('word');
  await expect(editor).toHaveText('**word**');

  await editor.fill('one two');
  await editor.press('End');
  for (let i = 0; i < 3; i++) await editor.press('Shift+ArrowLeft');
  await expect(popup).toBeVisible();
  await editor.press('Escape');
  await expect(popup).toBeHidden();
  await editor.press(shortcut);
  await expect(popup).toBeVisible();
  await editor.press('Escape');
  await expect(editor).toHaveText('one two');
  await editor.press(shortcut);
  await editor.press('2');
  await expect(editor).toHaveText('one *two*');
  await editor.press('ControlOrMeta+z');
  await expect(editor).toHaveText('one two');
  await editor.press('ControlOrMeta+a');
  await editor.press('3');
  await expect(editor).toHaveText('3');
});

test('formats selected text with the direct shortcuts', async ({ editorPage }) => {
  const editor = editorPage.editor;
  const modifier = process.platform === 'darwin' ? 'Meta+' : 'Alt+';
  const results = ['**word**', '*word*', '[word](https://)', '`word`', '~~word~~', '> word'];
  for (const [index, result] of results.entries()) {
    await editor.fill('word');
    await editor.press('ControlOrMeta+a');
    await editor.press(modifier + String(index + 1));
    await expect(editor).toHaveText(result);
  }
});
