import AxeBuilder from '@axe-core/playwright';
import { _electron as electron, expect, test } from '@playwright/test';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('restores window size after restarting', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'noteeditor-window-'));
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined;
  try {
    const launch = () => electron.launch({ args: ['.', `--user-data-dir=${directory}`] });
    app = await launch();
    await app.firstWindow();
    expect(await realpath(await app.evaluate(({ app }) => app.getPath('userData')))).toBe(
      await realpath(directory),
    );
    expect(
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize()),
    ).toEqual([800, 600]);
    expect(
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getMinimumSize()),
    ).toEqual([800, 600]);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(900, 650));
    await expect
      .poll(() => app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize()))
      .toEqual([900, 650]);
    await app.close();
    app = undefined;
    app = await launch();
    await app.firstWindow();
    expect(
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize()),
    ).toEqual([900, 650]);
  } finally {
    await app?.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('launches the application without accessibility violations', async () => {
  const app = await electron.launch({ args: ['.'] });

  try {
    const window = await app.firstWindow();
    const toggle = window.getByRole('button', { name: 'Toggle sidebar' });
    const editor = window.getByRole('textbox', { name: 'Markdown editor' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(window.locator('app-sidebar')).toHaveCSS('width', '0px');
    if (process.platform === 'darwin') {
      await expect(window.locator('.titlebar')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
    await expect(window.getByRole('button', { name: 'New note' })).toHaveCount(0);
    expect((await new AxeBuilder({ page: window }).setLegacyMode().analyze()).violations).toEqual(
      [],
    );
    const toggleBox = await toggle.boundingBox();
    const editorBox = await editor.boundingBox();
    expect(toggleBox!.width).toBe(32);
    expect(toggleBox!.x + toggleBox!.width).toBeLessThanOrEqual(editorBox!.x);
    const collapsedWidth = editorBox!.width;
    await toggle.focus();
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const sidebar = window.getByRole('complementary');
    await expect
      .poll(async () => {
        const button = await toggle.boundingBox();
        const panel = await sidebar.boundingBox();
        return button!.x >= panel!.x && button!.x + button!.width <= panel!.x + panel!.width;
      })
      .toBe(true);
    await expect.poll(async () => (await editor.boundingBox())!.width).toBeLessThan(collapsedWidth);
    const titlebar = window.locator('.titlebar');
    if (process.platform === 'darwin') {
      await expect(titlebar).toBeVisible();
      await expect(titlebar).toHaveCSS('height', '48px');
      await expect(titlebar).toHaveCSS('app-region', 'drag');
      await expect(titlebar).toHaveCSS('background-image', 'none');
      await expect(titlebar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      const sidebarBox = await sidebar.boundingBox();
      const titleBox = await sidebar.getByRole('heading', { name: 'Noteeditor' }).boundingBox();
      expect(sidebarBox?.x).toBe(0);
      expect(sidebarBox?.y).toBe(0);
      expect(titleBox!.y).toBeGreaterThanOrEqual(48);
    } else {
      await expect(titlebar).toHaveCount(0);
    }
    await expect(sidebar.getByRole('heading', { name: 'Noteeditor', level: 1 })).toBeVisible();
    const buttonBox = await toggle.boundingBox();
    const headingBox = await sidebar
      .getByRole('heading', { name: 'Noteeditor', level: 1 })
      .boundingBox();
    expect(headingBox!.x).toBeGreaterThan(buttonBox!.x + buttonBox!.width);
    expect(
      Math.abs(headingBox!.y + headingBox!.height / 2 - buttonBox!.y - buttonBox!.height / 2),
    ).toBeLessThan(3);
    await expect(sidebar.getByRole('heading', { name: 'Recent files' })).toBeVisible();
    await expect(sidebar.getByRole('heading', { name: 'Most common tags' })).toBeVisible();
    await expect(sidebar.getByText('Meeting notes')).toBeVisible();
    await expect(sidebar.getByText('Ideas')).toBeVisible();
    await expect(sidebar.getByRole('button', { name: 'New note' })).toBeVisible();
    await expect(editor).toBeVisible();
    await editor.fill('# A note');
    await expect(editor).toContainText('# A note');

    const results = await new AxeBuilder({ page: window }).setLegacyMode().analyze();
    expect(results.violations).toEqual([]);
    await toggle.press('Space');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(window.getByRole('button', { name: 'New note' })).toHaveCount(0);
    await expect
      .poll(async () => (await editor.boundingBox())!.width)
      .toBeCloseTo(collapsedWidth, 0);
  } finally {
    await app.close();
  }
});

test('keeps the sidebar toggle clear of the note title while animating', async () => {
  const app = await electron.launch({ args: ['.'] });
  try {
    const window = await app.firstWindow();
    const toggle = window.getByRole('button', { name: 'Toggle sidebar' });
    for (const expanded of [true, false]) {
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', String(expanded));
      const transitions = await window.evaluate(async () => {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        const animations = document
          .getAnimations()
          .filter(
            (animation) =>
              animation instanceof CSSTransition && animation.transitionProperty === 'width',
          );
        for (const animation of animations) animation.pause();
        const color = document
          .getAnimations()
          .find(
            (animation) =>
              animation instanceof CSSTransition && animation.transitionProperty === 'color',
          );
        color?.pause();
        return { width: animations.length, color: !!color };
      });
      expect(transitions).toEqual({ width: 2, color: true });
      for (const time of [20, 100, 180]) {
        await window.evaluate((currentTime) => {
          for (const animation of document.getAnimations()) {
            if (animation instanceof CSSTransition && animation.transitionProperty === 'width') {
              animation.currentTime = currentTime;
            }
          }
        }, time);
        const button = await toggle.boundingBox();
        const title = await window.getByRole('heading', { name: 'Untitled' }).boundingBox();
        expect(title!.x).toBeGreaterThanOrEqual(button!.x + button!.width);
      }
      await window.evaluate(() => {
        for (const animation of document.getAnimations()) {
          if (
            animation instanceof CSSTransition &&
            ['width', 'color'].includes(animation.transitionProperty)
          ) {
            animation.finish();
          }
        }
      });
    }
  } finally {
    await app.close();
  }
});

test('creates separate notes and protects unsaved changes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'noteeditor-new-'));
  const app = await electron.launch({ args: ['.'] });
  try {
    await app.evaluate(({ app }, userData) => app.setPath('userData', userData), directory);
    const window = await app.firstWindow();
    const editor = window.getByRole('textbox', { name: 'Markdown editor' });
    await window.getByRole('button', { name: 'Toggle sidebar' }).click();
    const newNote = window.getByRole('button', { name: 'New note' });
    await expect(window.getByRole('heading', { name: 'Untitled' })).toBeVisible();
    await expect(window.getByText('Ideas', { exact: true }).last()).toBeVisible();
    await newNote.click();
    await expect(editor).toBeEmpty();
    await editor.fill('First note');
    await newNote.click();
    let prompt = window.getByRole('dialog', { name: 'Unsaved changes' });
    await expect(prompt).toBeVisible();
    expect((await new AxeBuilder({ page: window }).setLegacyMode().analyze()).violations).toEqual(
      [],
    );
    await prompt.getByRole('button', { name: 'Cancel' }).click();
    await expect(editor).toContainText('First note');
    await newNote.click();
    prompt = window.getByRole('dialog', { name: 'Unsaved changes' });
    await prompt.getByRole('button', { name: 'Save', exact: true }).click();
    const saveDialog = window.getByRole('dialog', { name: 'Save note' });
    await saveDialog.getByLabel('Note title').fill('First');
    await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(editor).toBeEmpty();
    await editor.press('Meta+z');
    await expect(editor).toBeEmpty();
    await expect
      .poll(() => readFile(join(directory, 'notes', 'First.md'), 'utf8').catch(() => ''))
      .toBe('First note');
    await editor.fill('Second note');
    await editor.press('Meta+s');
    await saveDialog.getByLabel('Note title').fill('Second');
    await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'Second' })).toBeVisible();
    await expect
      .poll(() => readFile(join(directory, 'notes', 'Second.md'), 'utf8').catch(() => ''))
      .toBe('Second note');
    expect(await readFile(join(directory, 'notes', 'First.md'), 'utf8')).toBe('First note');
    await editor.fill('Discard me');
    await newNote.click();
    await window
      .getByRole('dialog', { name: 'Unsaved changes' })
      .getByRole('button', { name: 'Discard' })
      .click();
    await expect(editor).toBeEmpty();
    await expect(window.getByRole('heading', { name: 'Untitled' })).toBeVisible();
    expect(await readFile(join(directory, 'notes', 'Second.md'), 'utf8')).toBe('Second note');
  } finally {
    await app.close();
    await rm(directory, { recursive: true, force: true });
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
    await expect(window.getByRole('main').getByText('Unsaved changes')).toBeVisible();
    await expect(editor).toContainText('Changed during save');
  } finally {
    await app.close();
  }
});

test('keeps the current note when creating a note is canceled or saving fails', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'noteeditor-new-failure-'));
  const invalidDirectory = join(directory, 'file');
  await writeFile(invalidDirectory, 'not a directory');
  const app = await electron.launch({ args: ['.'] });
  try {
    await app.evaluate(({ app }, userData) => app.setPath('userData', userData), invalidDirectory);
    const window = await app.firstWindow();
    const editor = window.getByRole('textbox', { name: 'Markdown editor' });
    await window.getByRole('button', { name: 'Toggle sidebar' }).click();
    const newNote = window.getByRole('button', { name: 'New note' });
    const prompt = window.getByRole('dialog', { name: 'Unsaved changes' });
    const saveDialog = window.getByRole('dialog', { name: 'Save note' });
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
  } finally {
    await app.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('keeps newer edits when saving before a new note', async () => {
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
    await window.getByRole('button', { name: 'Toggle sidebar' }).click();
    await window.getByRole('button', { name: 'New note' }).click();
    await window
      .getByRole('dialog', { name: 'Unsaved changes' })
      .getByRole('button', { name: 'Save', exact: true })
      .click();
    const saveDialog = window.getByRole('dialog', { name: 'Save note' });
    await saveDialog.getByLabel('Note title').fill('Note');
    await saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
    await editor.fill('Newer edits');
    await expect(window.getByRole('heading', { name: 'Note', exact: true })).toBeVisible();
    await expect(editor).toContainText('Newer edits');
    await expect(window.getByRole('main').getByText('Unsaved changes')).toBeVisible();
  } finally {
    await app.close();
  }
});
