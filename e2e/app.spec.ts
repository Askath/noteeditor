import AxeBuilder from '@axe-core/playwright';
import { _electron as electron, expect, test } from '@playwright/test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('launches the application without accessibility violations', async () => {
  const app = await electron.launch({ args: ['.'] });

  try {
    const window = await app.firstWindow();
    const sidebar = window.getByRole('complementary');
    await expect(sidebar.getByRole('heading', { name: 'Noteeditor', level: 1 })).toBeVisible();
    await expect(sidebar.getByRole('heading', { name: 'Recent files' })).toBeVisible();
    await expect(sidebar.getByRole('heading', { name: 'Most common tags' })).toBeVisible();
    await expect(sidebar.getByText('Meeting notes')).toBeVisible();
    await expect(sidebar.getByText('Ideas')).toBeVisible();
    await expect(sidebar.getByRole('button')).toHaveCount(0);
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

test('saves Markdown on first and subsequent shortcuts', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'noteeditor-'));
  const file = join(directory, 'notes', 'Note 1.md');
  await mkdir(join(directory, 'notes'));
  await writeFile(join(directory, 'notes', 'Note.md'), 'Existing note');
  const app = await electron.launch({ args: ['.'] });
  try {
    await app.evaluate(({ app, dialog }, userData) => {
      app.setPath('userData', userData);
      dialog.showSaveDialog = async () => {
        throw new Error('Native dialog must not open');
      };
    }, directory);
    const window = await app.firstWindow();
    const editor = window.getByRole('textbox', { name: 'Markdown editor' });
    await editor.fill('# First');
    await editor.press('Meta+s');
    const modal = window.getByRole('dialog', { name: 'Save note' });
    await expect(modal).toBeVisible();
    const box = await modal.boundingBox();
    const viewport = await window.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    expect(box).not.toBeNull();
    expect(Math.abs(box!.x + box!.width / 2 - viewport.width / 2)).toBeLessThan(2);
    expect(Math.abs(box!.y + box!.height / 2 - viewport.height / 2)).toBeLessThan(2);
    expect((await new AxeBuilder({ page: window }).setLegacyMode().analyze()).violations).toEqual(
      [],
    );
    await modal.getByLabel('Note title').fill('Note');
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect.poll(() => readFile(file, 'utf8').catch(() => '')).toBe('# First');
    expect(await readFile(join(directory, 'notes', 'Note.md'), 'utf8')).toBe('Existing note');
    await editor.fill('# Second');
    await editor.press('Meta+s');
    await expect.poll(() => readFile(file, 'utf8')).toBe('# Second');
  } finally {
    await app.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('preserves edits when saving is canceled or fails', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'noteeditor-'));
  const invalidDirectory = join(directory, 'file');
  await writeFile(invalidDirectory, 'not a directory');
  const app = await electron.launch({ args: ['.'] });
  try {
    await app.evaluate(({ app }, userData) => app.setPath('userData', userData), invalidDirectory);
    const window = await app.firstWindow();
    const editor = window.getByRole('textbox', { name: 'Markdown editor' });
    await editor.fill('Unsaved text');
    await editor.press('Meta+s');
    const modal = window.getByRole('dialog', { name: 'Save note' });
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(editor).toContainText('Unsaved text');
    await expect(editor).toBeFocused();
    await editor.press('Meta+s');
    await modal.press('Escape');
    await expect(modal).not.toBeVisible();
    await expect(editor).toBeFocused();
    await editor.press('Meta+s');
    await modal.getByLabel('Note title').fill('Note');
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(window.getByRole('alert')).toContainText('Could not save');
    await expect(editor).toContainText('Unsaved text');
  } finally {
    await app.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('keeps edits made during a save unsaved', async () => {
  const app = await electron.launch({ args: ['.'] });
  try {
    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('save-note');
      ipcMain.handle(
        'save-note',
        () => new Promise((resolve) => setTimeout(() => resolve(true), 500)),
      );
    });
    const window = await app.firstWindow();
    const editor = window.getByRole('textbox', { name: 'Markdown editor' });
    await editor.fill('First');
    await editor.press('Meta+s');
    const modal = window.getByRole('dialog', { name: 'Save note' });
    await modal.getByLabel('Note title').fill('Note');
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await editor.fill('Changed during save');
    await window.waitForTimeout(600);
    await expect(window.getByText('Unsaved changes')).toBeVisible();
    await expect(editor).toContainText('Changed during save');
  } finally {
    await app.close();
  }
});
