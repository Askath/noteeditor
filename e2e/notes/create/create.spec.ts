import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('creates separate notes and protects unsaved changes', async ({ window, editorPage }) => {
  const editor = editorPage.editor;
  await editorPage.sidebarToggle.click();
  const newNote = editorPage.newNote;
  await expect(window.getByRole('heading', { name: 'Untitled' })).toBeVisible();
  await expect(window.locator('#sidebar').getByText('Ideas', { exact: true })).toBeVisible();
  await newNote.click();
  await expect(editor).toBeEmpty();
  await editor.fill('First note');
  await newNote.click();
  let prompt = editorPage.unsavedDialog;
  await expect(prompt).toBeVisible();
  await expectNoAccessibilityViolations(window);
  await prompt.getByRole('button', { name: 'Cancel' }).click();
  await expect(editor).toContainText('First note');
  await newNote.click();
  prompt = editorPage.unsavedDialog;
  await prompt.getByRole('button', { name: 'Save', exact: true }).click();
  const saveDialog = editorPage.saveDialog;
  await saveDialog.getByLabel('Note title').fill('First');
  await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editor).toBeEmpty();
  await editor.press('Meta+z');
  await expect(editor).toBeEmpty();
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();
  const explorer = window.getByRole('complementary', { name: 'Project explorer' });
  const first = explorer.getByRole('button', { name: /^First/ });
  await expect(first).toBeVisible();
  await editor.fill('Second note');
  await editor.press('Meta+s');
  await saveDialog.getByLabel('Note title').fill('Second');
  await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(window.getByRole('heading', { name: 'Second' })).toBeVisible();
  const second = explorer.getByRole('button', { name: /^Second/ });
  await expect(second).toHaveAttribute('aria-current', 'true');
  await editor.fill('Discard me');
  await newNote.click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Discard' }).click();
  await expect(editor).toBeEmpty();
  await expect(window.getByRole('heading', { name: 'Untitled' })).toBeVisible();
  await first.click();
  await expect(editor).toContainText('First note');
  await second.click();
  await expect(editor).toContainText('Second note');
});

test('keeps the current note when creating a note is canceled or saving fails', async ({
  app,
  window,
  dataDir,
  editorPage,
}) => {
  const invalidDirectory = join(dataDir, 'file');
  await writeFile(invalidDirectory, 'not a directory');
  await app.evaluate(({ app }, userData) => app.setPath('userData', userData), invalidDirectory);
  const editor = editorPage.editor;
  await editorPage.sidebarToggle.click();
  const newNote = editorPage.newNote;
  const prompt = editorPage.unsavedDialog;
  const saveDialog = editorPage.saveDialog;
  await editor.fill('Keep this');
  await newNote.click();
  await prompt.press('Escape');
  await expect(editor).toContainText('Keep this');
  await newNote.click();
  await prompt.getByRole('button', { name: 'Save', exact: true }).click();
  await saveDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(editor).toContainText('Keep this');
  await newNote.click();
  await prompt.getByRole('button', { name: 'Save', exact: true }).click();
  await saveDialog.getByLabel('Note title').fill('Note');
  await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(window.getByRole('alert')).toContainText('Could not save');
  await expect(editor).toContainText('Keep this');
});

test('keeps newer edits when saving before a new note', async ({ app, window, editorPage }) => {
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
  await editorPage.sidebarToggle.click();
  await editorPage.newNote.click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Save', exact: true }).click();
  const saveDialog = editorPage.saveDialog;
  await saveDialog.getByLabel('Note title').fill('Note');
  await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await editor.fill('Newer edits');
  await expect(window.getByRole('heading', { name: 'Note', exact: true })).toBeVisible();
  await expect(editor).toContainText('Newer edits');
  await expect(window.getByRole('main').getByText('Unsaved changes')).toBeVisible();
});
