import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('updates the side-by-side preview and clears it for a new note', async ({
  window,
  editorPage,
}) => {
  const editor = editorPage.editor;
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  await expect(preview).toBeVisible();
  await expect(window.locator('app-preview')).toHaveCSS('border-left-width', '0px');
  await expect(window.locator('.cm-gutters')).toHaveCSS('border-right-width', '0px');
  await expect(window.locator('main > header')).toHaveCSS('border-bottom-width', '0px');
  const editorBox = await editor.boundingBox();
  const previewBox = await preview.boundingBox();
  expect(editorBox!.x).toBeLessThan(previewBox!.x);
  await editor.fill('# Preview heading\n\n**bold**\n\n- [x] Done');
  await expect(preview.getByRole('heading', { name: 'Preview heading' })).toBeVisible();
  await expect(preview.locator('strong')).toHaveText('bold');
  await expect(preview.locator('input[type="checkbox"]')).toBeDisabled();
  await expectNoAccessibilityViolations(window);
  await editorPage.sidebarToggle.click();
  await editorPage.newNote.click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Discard' }).click();
  await expect(editor).toBeEmpty();
  await expect(preview).toBeEmpty();
  await editor.fill('New note');
  await expect(preview).toHaveText('New note');
});

test('switches views with shortcuts from editor and preview', async ({ window, editorPage }) => {
  const editor = editorPage.editor;
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await editor.fill('# Shortcut note');
  await expect(preview).toBeVisible();
  await editor.press(`${modifier}+e`);
  await expect(preview).toBeHidden();
  await expect(editor).toBeFocused();
  await editor.press(`${modifier}+e`);
  await expect(editor).toBeHidden();
  await expect(preview).toBeVisible();
  await expect(window.locator('app-preview')).toBeFocused();
  await expect(window.locator('app-preview')).toHaveCSS('outline-style', 'none');
  await window.keyboard.press(`${modifier}+e`);
  await expect(editor).toBeFocused();
  await editor.press(`${modifier}+p`);
  await expect(preview).toBeVisible();
  await expect(editor).toBeFocused();
  await editor.press(`${modifier}+e`);
  await editor.press(`${modifier}+e`);
  await window.keyboard.press(`${modifier}+p`);
  await expect(editor).toBeFocused();
  await expect(preview).toBeVisible();
  await expect(editor).toContainText('# Shortcut note');
  await expectNoAccessibilityViolations(window);

  await window.getByRole('button', { name: 'Editor only' }).focus();
  await window.keyboard.press(`${modifier}+e`);
  await expect(preview).toBeVisible();
  await editor.focus();
  await editor.press(`${modifier}+s`);
  await expect(editorPage.saveDialog).toBeVisible();
  await window.keyboard.press(`${modifier}+e`);
  await expect(editorPage.saveDialog).toBeVisible();
  await expect(preview).toBeVisible();
});

test('selects editor, side-by-side, and preview views from the centered control', async ({
  window,
  editorPage,
}) => {
  const editor = editorPage.editor;
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  await editor.fill('# Kept note');
  await expect(preview.getByRole('heading', { name: 'Kept note' })).toBeVisible();
  const group = window.getByRole('group', { name: 'Editor view' });
  const editorButton = group.getByRole('button', { name: 'Editor only' });
  const splitButton = group.getByRole('button', { name: 'Side-by-side' });
  const previewButton = group.getByRole('button', { name: 'Preview only' });
  await expect(splitButton).toHaveAttribute('aria-pressed', 'true');
  const groupBox = await group.boundingBox();
  const mainBox = await window.locator('main').boundingBox();
  expect(groupBox!.y).toBe(8);
  if (process.platform === 'darwin') {
    await expect(window.locator('app-toolbar')).toHaveCSS('app-region', 'no-drag');
  }
  expect(
    Math.abs(groupBox!.x + groupBox!.width / 2 - mainBox!.x - mainBox!.width / 2),
  ).toBeLessThan(2);
  await editorButton.click();
  await expect(editor).toBeVisible();
  await expect(preview).toBeHidden();
  await expect(editorButton).toHaveAttribute('aria-pressed', 'true');
  await expectNoAccessibilityViolations(window);
  await previewButton.focus();
  await previewButton.press('Enter');
  await expect(editor).toBeHidden();
  await expect(preview.getByRole('heading', { name: 'Kept note' })).toBeVisible();
  await expect(previewButton).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await splitButton.click();
  await expect(editor).toBeVisible();
  await expect(editor).toContainText('# Kept note');
  await expect(preview).toBeVisible();
  await expect(splitButton).toHaveAttribute('aria-pressed', 'true');
  await expectNoAccessibilityViolations(window);
});
