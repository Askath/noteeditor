import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('saves Markdown on first and subsequent shortcuts', async ({ app, window, editorPage }) => {
  await app.evaluate(({ dialog }) => {
    dialog.showSaveDialog = async () => {
      throw new Error('Native dialog must not open');
    };
  });
  const editor = editorPage.editor;
  await editor.fill('# First');
  await editor.press('ControlOrMeta+s');
  const modal = editorPage.saveDialog;
  await expect(modal).toBeVisible();
  const box = await modal.boundingBox();
  const viewport = await window.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  expect(box).not.toBeNull();
  expect(Math.abs(box!.x + box!.width / 2 - viewport.width / 2)).toBeLessThan(2);
  expect(Math.abs(box!.y + box!.height / 2 - viewport.height / 2)).toBeLessThan(2);
  await expectNoAccessibilityViolations(window);
  await modal.getByLabel('Note title').fill('Note');
  await modal.getByRole('button', { name: 'Save', exact: true }).click();
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();
  const note = window
    .getByRole('complementary', { name: 'Project explorer' })
    .getByRole('button', { name: /^Note/ });
  await expect(note).toHaveAttribute('aria-current', 'true');
  await editor.fill('# Second');
  await editor.press('ControlOrMeta+s');
  await expect(window.getByRole('main').getByText('Unsaved changes')).toBeHidden();
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await editorPage.newNote.click();
  await expect(editor).toBeEmpty();
  await note.press('Enter');
  await expect(editor).toContainText('# Second');
});

test('preserves edits when saving is canceled or fails', async ({
  app,
  window,
  dataDir,
  editorPage,
}) => {
  const invalidDirectory = join(dataDir, 'file');
  await writeFile(invalidDirectory, 'not a directory');
  await app.evaluate(({ app }, userData) => app.setPath('userData', userData), invalidDirectory);
  const editor = editorPage.editor;
  await editor.fill('Unsaved text');
  await editor.press('ControlOrMeta+s');
  const modal = editorPage.saveDialog;
  await modal.getByRole('button', { name: 'Cancel' }).click();
  await expect(editor).toContainText('Unsaved text');
  await expect(editor).toBeFocused();
  await editor.press('ControlOrMeta+s');
  await modal.press('Escape');
  await expect(modal).not.toBeVisible();
  await expect(editor).toBeFocused();
  await editor.press('ControlOrMeta+s');
  await modal.getByLabel('Note title').fill('Note');
  await modal.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(window.getByRole('alert')).toContainText('Could not save');
  await window.screenshot({ path: test.info().outputPath('error.png') });
  await expect(editor).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await window.getByRole('button', { name: 'Dismiss error' }).click();
  await expect(window.getByRole('alert')).toHaveCount(0);
  await expect(editor).toBeFocused();
  await expect(editor).toContainText('Unsaved text');
});

test('keeps edits made during a save unsaved', async ({ app, window, editorPage }) => {
  await app.evaluate(({ ipcMain }) => {
    ipcMain.removeHandler('save-note');
    ipcMain.handle(
      'save-note',
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                id: 'saved',
                projectId: 'default',
                notebookId: 'default',
                title: 'Note',
                revision: 1,
                updatedAt: 0,
                tags: [],
              }),
            500,
          ),
        ),
    );
  });
  const editor = editorPage.editor;
  await editor.fill('First');
  await editor.press('ControlOrMeta+s');
  const modal = editorPage.saveDialog;
  await modal.getByLabel('Note title').fill('Note');
  await modal.getByRole('button', { name: 'Save', exact: true }).click();
  await editor.fill('Changed during save');
  await expect(window.getByRole('heading', { name: 'Note', exact: true })).toBeVisible();
  await expect(window.getByRole('main').getByText('Unsaved changes')).toBeVisible();
  await expect(editor).toContainText('Changed during save');
});

test('preserves Markdown through view and theme changes, save and reopen', async ({
  editorPage,
  window,
}) => {
  const { editor, saveDialog, newNote } = editorPage;
  const lines = [
    '---',
    'tags: [travel, ideas]',
    '---',
    '',
    '# Café at dawn',
    '',
    'First line  ',
    'second line',
    '',
    '- [ ] Pack',
  ];
  await editor.fill(lines.join('\n'));
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  await expect(preview.getByRole('heading', { name: 'Café at dawn' })).toBeVisible();
  const views = window.getByRole('group', { name: 'Editor view' });
  await views.getByRole('button', { name: 'Preview only' }).click();
  await expect(editor).toBeHidden();
  await window.getByRole('button', { name: 'Dark mode' }).click();
  await expect(window.locator('html')).toHaveAttribute('data-theme', 'light');
  await views.getByRole('button', { name: 'Side-by-side' }).click();
  await expect(window.getByRole('main').getByText('Unsaved changes')).toBeVisible();
  await editor.press('ControlOrMeta+s');
  await saveDialog.getByLabel('Note title').fill('Route journal');
  await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(window.getByRole('heading', { name: 'Route journal', exact: true })).toBeVisible();
  await newNote.click();
  await expect(editor).toBeEmpty();
  await editor.press('ControlOrMeta+o');
  const dialog = window.getByRole('dialog', { name: 'Open note' });
  await dialog.getByRole('combobox').fill('Route journal');
  await dialog.getByRole('option', { name: /Route journal/ }).click();
  await expect(preview.getByRole('heading', { name: 'Café at dawn' })).toBeVisible();
  // Compare each line exactly, including the two spaces that encode a hard break.
  await expect.poll(() => editor.locator('.cm-line').allTextContents()).toEqual(lines);
});
