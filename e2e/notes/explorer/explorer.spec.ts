import { _electron as electron, type Locator, type Page } from '@playwright/test';
import { expect, test } from '../../fixtures';
import { EditorPage } from '../../pages/editor-page';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

async function openExplorer(window: Page) {
  // The note list switches to a nested tree when Library is collapsed.
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await expect(window.getByRole('button', { name: 'Toggle project explorer' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  return window.getByRole('complementary', { name: 'Project explorer' });
}

async function makeFolder(window: Page, explorer: Locator, name: string) {
  await explorer.getByRole('button', { name: 'New folder' }).click();
  const dialog = window.getByRole('dialog', { name: 'New folder' });
  const nameInput = dialog.getByLabel('Folder name');
  await expect(nameInput).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await nameInput.fill(name);
  await dialog.getByRole('button', { name: 'Create folder' }).click();
  await expect(explorer.getByRole('button', { name, exact: true })).toBeVisible();
}

async function saveNote(editorPage: EditorPage, title: string, markdown = 'Saved body') {
  await editorPage.editor.fill(markdown);
  await editorPage.editor.press('ControlOrMeta+s');
  const dialog = editorPage.saveDialog;
  await dialog.getByLabel('Note title').fill(title);
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
}

test('shows five recently saved notes and keeps order when opening one', async ({
  window,
  editorPage,
}) => {
  for (let index = 1; index <= 6; index++) {
    if (index > 1) await editorPage.newNote.click();
    await editorPage.editor.fill(`Saved body ${index}`);
    await editorPage.editor.press('ControlOrMeta+s');
    await editorPage.saveDialog.getByLabel('Note title').fill(`Recent ${index}`);
    await editorPage.saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  }

  await window.getByRole('button', { name: 'Recent', exact: true }).click();
  await expect(window.locator('#sidebar').getByText('Recent 6')).toHaveCount(0);
  const recent = window.locator('.note-entry');
  await expect(recent).toHaveCount(5);
  await expect(recent.first()).toHaveAccessibleName('Recent 6');
  await expect(recent.last()).toHaveAccessibleName('Recent 2');
  await recent.first().click();
  await expect(window.getByRole('heading', { name: 'Recent 6', level: 2 })).toBeVisible();
  await expect(recent.first()).toHaveAccessibleName('Recent 6');
});

test('filters the explorer from sidebar tags, including notes in closed folders', async ({
  app,
  window,
  editorPage,
}, testInfo) => {
  const explorer = await openExplorer(window);
  await makeFolder(window, explorer, 'Research folder');
  await saveNote(editorPage, 'New source', '---\ntags: Ideas, Research\n---\n# Source');
  const source = explorer.getByRole('button', { name: /^New source/ });
  const folder = explorer.getByRole('button', { name: 'Research folder', exact: true });
  await source.dragTo(folder);
  await expect(folder).toHaveAttribute('aria-expanded', 'true');
  await folder.click();
  await expect(source).toBeHidden();
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();

  await editorPage.sidebarToggle.click();
  const research = window
    .locator('app-sidebar')
    .getByRole('button', { name: 'Research 1', exact: true });
  await expect(research).toBeVisible();
  await research.press('Enter');
  await expect(source).toBeVisible();
  await expect(explorer.getByRole('button', { name: /^Welcome to Feder/ })).toBeHidden();
  const tagSearch = explorer.getByRole('searchbox', { name: 'Search titles and tags' });
  await tagSearch.fill('NEW');
  await expect(source).toBeVisible();
  await expect(explorer.getByRole('button', { name: /^Welcome to Feder/ })).toBeHidden();
  await tagSearch.fill('#research #ideas');
  await expect(source).toBeVisible();
  await expect(explorer.getByRole('button', { name: /^Keyboard shortcuts/ })).toBeHidden();
  await tagSearch.fill('#research #missing');
  await expect(explorer.getByText('No notes with this tag.')).toBeVisible();
  await tagSearch.fill('#Research');
  const clear = explorer.getByRole('button', { name: 'Clear filter' });
  for (const theme of ['dark', 'light']) {
    if (theme === 'light')
      await window.getByRole('button', { name: 'Dark mode', exact: true }).click();
    await expect(window.locator('html')).toHaveAttribute('data-theme', theme);
    // The search input takes the accent on focus. Clear retains its neutral border.
    await tagSearch.focus();
    await expect(clear).toHaveCSS('border-width', '1px');
    await expect(clear).toHaveCSS('border-style', 'solid');
    await expect(clear).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    const border = await clear.evaluate((button) => getComputedStyle(button).border);
    await expect(tagSearch).not.toHaveCSS('border', border);
    await clear.hover();
    await expect(clear).toHaveCSS('border', border);
    await tagSearch.press('Tab');
    await expect(clear).toBeFocused();
    await expect(clear).toHaveCSS('outline-width', '2px');
    await expect(clear).toHaveCSS('border', border);
    await expectNoAccessibilityViolations(window);
    await window.screenshot({ path: testInfo.outputPath(`tag-filter-${theme}.png`) });
  }
  await clear.click();
  await expect(explorer.getByRole('button', { name: /^Welcome to Feder/ })).toBeVisible();
  // All notes includes notes in collapsed folders.
  await expect(source).toBeVisible();

  await window.locator('app-sidebar').getByRole('button', { name: 'Ideas 2', exact: true }).click();
  await editorPage.editor.fill('Unsaved source draft');
  await explorer.getByRole('button', { name: /^Welcome to Feder/ }).click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(editorPage.editor).toContainText('Unsaved source draft');

  await research.click();
  await editorPage.editor.fill('# Source with no tags');
  await editorPage.editor.press('ControlOrMeta+s');
  await expect(research).toBeHidden();
  await expect(explorer.getByText('No notes with this tag.')).toBeVisible();

  await app.evaluate(({ Menu, BrowserWindow }) => {
    const item = Menu.getApplicationMenu()?.getMenuItemById('new-project');
    if (!item) throw new Error('New Project menu item missing');
    const window = BrowserWindow.getAllWindows()[0];
    item.click(undefined, window, window.webContents);
  });
  const project = window.getByRole('dialog', { name: 'New project' });
  await project.getByLabel('Project name').fill('Empty project');
  await project.getByRole('button', { name: 'Create project' }).click();
  await expect(window.getByRole('button', { name: 'Empty project', exact: true })).toBeVisible();
  await expect(clear).toBeHidden();
  await expect(window.locator('app-sidebar .tag-dot')).toHaveCount(0);
});

test('creates nested folders and moves a dirty note by drag and context menu', async ({
  app,
  window,
  editorPage,
}, testInfo) => {
  const explorer = await openExplorer(window);
  await makeFolder(window, explorer, 'Projects');
  await explorer.getByRole('button', { name: 'Projects', exact: true }).click();
  await makeFolder(window, explorer, 'Drafts');
  await saveNote(editorPage, 'Working note');
  const note = explorer.getByRole('button', { name: /^Working note/ });
  await expect(note).toBeVisible();
  await editorPage.editor.fill('Unsaved draft');
  const destination = explorer.getByRole('button', { name: 'Drafts', exact: true });
  await note.dragTo(destination);
  const projects = explorer.getByRole('button', { name: 'Projects', exact: true });
  await expect(destination).toHaveAttribute('aria-expanded', 'true');
  await expect(note).toBeVisible();
  await expect(editorPage.editor).toContainText('Unsaved draft');
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('nested-explorer.png') });
  await projects.click();
  await expect(note).toBeHidden();
  await projects.click();

  await expect(explorer.getByRole('button', { name: 'Move Working note' })).toHaveCount(0);
  await app.evaluate(({ Menu, BrowserWindow }) => {
    Menu.prototype.popup = function () {
      const item = this.getMenuItemById('context-move-note');
      if (!item || item.label !== 'Move Note…') throw new Error('Move Note context item missing');
      const window = BrowserWindow.getAllWindows()[0];
      item.click(undefined, window, window.webContents);
    };
  });
  await note.click({ button: 'right' });
  const move = window.getByRole('dialog', { name: 'Move note' });
  await expect(move.getByLabel('Destination')).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await move.getByLabel('Destination').selectOption({ label: 'Project root' });
  await move.getByRole('button', { name: 'Move', exact: true }).press('Enter');
  await expect(move).toBeHidden();
  await projects.click();
  await expect(note).toBeVisible();
  await expect(editorPage.editor).toContainText('Unsaved draft');
  await note.press('Shift+F10');
  await expect(move).toBeVisible();
  await move.getByRole('button', { name: 'Cancel' }).click();
  await expect(move).toBeHidden();
});

test('remembers Name sort and nested folders after restarting', async ({ dataDir }) => {
  const launch = () => electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
  let app = await launch();
  try {
    let window = await app.firstWindow();
    let explorer = await openExplorer(window);
    await makeFolder(window, explorer, 'Projects');
    await explorer.getByRole('button', { name: 'Projects', exact: true }).click();
    await makeFolder(window, explorer, 'Drafts');
    const editorPage = new EditorPage(window);
    await saveNote(editorPage, 'Alpha');
    await expect(explorer.getByRole('button', { name: /^Alpha/ })).toBeVisible();
    await editorPage.sidebarToggle.click();
    await editorPage.newNote.click();
    await expect(editorPage.editor).toBeEmpty();
    await saveNote(editorPage, 'Zeta');
    const noteButtons = () => explorer.locator('button[draggable=true]');
    await expect(noteButtons().first()).toContainText('Zeta');
    await explorer.getByRole('button', { name: 'Sort' }).click();
    const byName = explorer.getByRole('radio', { name: 'Name' });
    await byName.click();
    await expect(byName).toBeHidden();
    await expect(noteButtons().first()).toContainText('Alpha');
    await app.close();

    app = await launch();
    window = await app.firstWindow();
    explorer = await openExplorer(window);
    await expect(noteButtons().first()).toContainText('Alpha');
    await explorer.getByRole('button', { name: 'Projects', exact: true }).click();
    await expect(explorer.getByRole('button', { name: 'Drafts', exact: true })).toBeVisible();
    await explorer.getByRole('button', { name: 'Sort' }).click();
    await expect(explorer.getByRole('radio', { name: 'Name' })).toBeChecked();
  } finally {
    await app.close();
  }
});

test('moves the open note from the File menu with the explorer closed', async ({
  app,
  window,
  editorPage,
}) => {
  const menuEnabled = () =>
    app.evaluate(({ Menu }) => Menu.getApplicationMenu()?.getMenuItemById('move-note')?.enabled);
  await expect.poll(menuEnabled).toBe(false);
  const explorer = await openExplorer(window);
  await makeFolder(window, explorer, 'Destination');
  await saveNote(editorPage, 'Open note');
  await expect(explorer.getByRole('button', { name: /^Open note/ })).toBeVisible();
  await expect.poll(menuEnabled).toBe(true);
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();
  await expect(explorer).toBeHidden();

  await app.evaluate(({ Menu, BrowserWindow }) => {
    const item = Menu.getApplicationMenu()?.getMenuItemById('move-note');
    if (!item || item.label !== 'Move Note…') throw new Error('Move Note File item missing');
    const window = BrowserWindow.getAllWindows()[0];
    item.click(undefined, window, window.webContents);
  });
  const move = window.getByRole('dialog', { name: 'Move note' });
  await expect(move).toBeVisible();
  await move.getByLabel('Destination').selectOption({ label: 'Destination' });
  await move.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(move).toBeHidden();
  await expect(editorPage.editor).toBeFocused();
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();
  const folder = explorer.getByRole('button', { name: 'Destination', exact: true });
  await expect(folder).toHaveAttribute('aria-expanded', 'true');
  await folder.click();
  await expect(explorer.getByRole('button', { name: /^Open note/ })).toBeHidden();
});

test('shows sample tags below the explorer note name and editor title', async ({
  window,
  editorPage,
}, testInfo) => {
  const explorer = await openExplorer(window);
  const welcome = explorer.getByRole('button', { name: /^Welcome to Feder/ });
  await expect(welcome.getByText('Getting started', { exact: true })).toBeVisible();
  await expect(welcome.getByText('Ideas', { exact: true })).toBeVisible();
  await expect(explorer.getByRole('button', { name: /^Keyboard shortcuts/ })).toBeVisible();
  await expect(explorer.getByRole('button', { name: /^How to use Feder/ })).toBeVisible();
  await welcome.click();

  const header = window.locator('main > header');
  await expect(header.getByRole('heading', { name: 'Welcome to Feder' })).toBeVisible();
  await expect(header.getByText('Getting started', { exact: true })).toBeVisible();
  await expect(header.getByText('Ideas', { exact: true })).toBeVisible();
  await expect(editorPage.editor).toContainText('Welcome to Feder');
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('sample-note-tags.png') });
});

test('uses consistent colored tag pills across locations and themes', async ({
  window,
}, testInfo) => {
  const explorer = await openExplorer(window);
  await explorer.getByRole('button', { name: /^Welcome to Feder/ }).click();
  await window.getByRole('button', { name: 'Toggle sidebar', exact: true }).click();
  const header = window.locator('main > header app-tag-pill').filter({ hasText: /^\s*Ideas\s*$/ });
  const dot = window
    .locator('app-sidebar')
    .getByRole('button', { name: 'Ideas 1', exact: true })
    .locator('.tag-dot');
  const row = explorer
    .locator('app-tag-pill')
    .filter({ hasText: /^\s*Ideas\s*$/ })
    .first();
  for (const theme of ['dark', 'light']) {
    await expect(window.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(dot).toBeVisible();
    await expect(dot).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(header).toHaveAttribute('data-color', /.+/);
    await expect(row).toHaveAttribute(
      'data-color',
      (await header.getAttribute('data-color')) ?? '',
    );
    const backgrounds = await Promise.all(
      [header, row].map((pill) =>
        pill.evaluate((element) => getComputedStyle(element).backgroundColor),
      ),
    );
    expect(new Set(backgrounds).size).toBe(1);
    await expectNoAccessibilityViolations(window);
    await window.screenshot({ path: testInfo.outputPath('tag-pills-' + theme + '.png') });
    if (theme === 'dark')
      await window.getByRole('button', { name: 'Dark mode', exact: true }).click();
  }
});
