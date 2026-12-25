import { EditorPage } from '../../pages/editor-page';
import { _electron as electron, type ElectronApplication } from '@playwright/test';
import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

async function openNoteMenu(app: ElectronApplication) {
  const accelerator = await app.evaluate(({ Menu, BrowserWindow }) => {
    const item = Menu.getApplicationMenu()?.getMenuItemById('open-note');
    if (!item) return null;
    const window = BrowserWindow.getAllWindows()[0];
    item.click(undefined, window, window?.webContents);
    return item.accelerator;
  });
  expect(accelerator).toBe('CommandOrControl+O');
}

test('opens notes with Enter or click while the explorer is closed', async ({
  app,
  window,
  editorPage,
}, testInfo) => {
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();
  await expect(window.getByRole('button', { name: 'Toggle project explorer' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(editorPage.project).toHaveText('Default project');
  await editorPage.editor.press(process.platform === 'darwin' ? 'Meta+o' : 'Control+o');
  const dialog = window.getByRole('dialog', { name: 'Open note' });
  const search = dialog.getByRole('combobox', { name: 'Search notes and content' });
  await expect(search).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('open-note.png') });
  await search.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(editorPage.editor).toBeFocused();

  await openNoteMenu(app);
  const firstTitle = await dialog.getByRole('option').first().locator('span').first().innerText();
  await search.press('Enter');
  await expect(
    window.getByRole('heading', { name: firstTitle, exact: true, level: 2 }),
  ).toBeVisible();

  await openNoteMenu(app);
  const second = dialog.getByRole('option').nth(1);
  const secondTitle = await second.locator('span').first().innerText();
  await second.click();
  await expect(
    window.getByRole('heading', { name: secondTitle, exact: true, level: 2 }),
  ).toBeVisible();
});

test('filters Open Note by exact tags and body prefixes', async ({
  app,
  window,
  editorPage,
}, testInfo) => {
  await expect(editorPage.project).toHaveText('Default project');
  await openNoteMenu(app);
  const dialog = window.getByRole('dialog', { name: 'Open note' });
  const search = dialog.getByRole('combobox', { name: 'Search notes and content' });
  await search.fill('#Markdown wri');
  await expect(dialog.getByRole('option')).toHaveCount(1);
  await expect(dialog.getByRole('option')).toContainText('How to use Noteeditor');
  await window.screenshot({ path: testInfo.outputPath('open-note-tag-body-search.png') });
  await search.fill('#Ideas started');
  await expect(dialog.getByRole('option')).toHaveCount(0);
  await search.fill('#Reference und');
  await expect(dialog.getByRole('option')).toHaveCount(1);
  await expect(dialog.getByRole('option')).toContainText('Keyboard shortcuts');
  await dialog.getByRole('option').click();
  await expect(window.getByRole('heading', { name: 'Keyboard shortcuts', level: 2 })).toBeVisible();
  await expect(editorPage.editor).toContainText('Undo');
});

for (const action of ['Cancel', 'Discard', 'Save'] as const) {
  test(`handles ${action} before opening a note from a draft`, async ({
    app,
    window,
    editorPage,
  }) => {
    await expect(editorPage.project).toHaveText('Default project');
    await editorPage.editor.fill('Unsaved quick-open draft');
    await openNoteMenu(app);
    const dialog = window.getByRole('dialog', { name: 'Open note' });
    const first = dialog.getByRole('option').first();
    const title = await first.locator('span').first().innerText();
    await first.click();
    await editorPage.unsavedDialog.getByRole('button', { name: action, exact: true }).click();

    if (action === 'Cancel') {
      await expect(editorPage.editor).toContainText('Unsaved quick-open draft');
      return;
    }
    if (action === 'Save') {
      await editorPage.saveDialog.getByLabel('Note title').fill('Quick-open draft');
      await editorPage.saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
    }
    await expect(window.getByRole('heading', { name: title, exact: true, level: 2 })).toBeVisible();
    if (action === 'Save') {
      await openNoteMenu(app);
      await dialog.getByRole('combobox').fill('Quick-open draft');
      await dialog.getByRole('option').click();
      await expect(editorPage.editor).toContainText('Unsaved quick-open draft');
    }
  });
}

test('restores the last viewed note on launch', async ({ dataDir }) => {
  const launch = () => electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
  let app = await launch();
  try {
    let window = await app.firstWindow();
    await expect(new EditorPage(window).project).toHaveText('Default project');
    await openNoteMenu(app);
    const dialog = window.getByRole('dialog', { name: 'Open note' });
    await dialog.getByRole('combobox').fill('How to use Noteeditor');
    await dialog.getByRole('option', { name: /How to use Noteeditor/ }).click();
    await expect(
      window.getByRole('heading', { name: 'How to use Noteeditor', level: 2 }),
    ).toBeVisible();
    await app.close();

    app = await launch();
    window = await app.firstWindow();
    await expect(
      window.getByRole('heading', { name: 'How to use Noteeditor', level: 2 }),
    ).toBeVisible();
    await expect(window.getByRole('textbox', { name: 'Markdown editor' })).toContainText(
      '# How to use Noteeditor',
    );
  } finally {
    await app.close();
  }
});

test('restores editing and the dirty draft after a failed open', async ({
  app,
  window,
  editorPage,
}) => {
  await expect(editorPage.project).toHaveText('Default project');
  await app.evaluate(({ ipcMain }) => {
    ipcMain.removeHandler('open-note');
    ipcMain.handle('open-note', () => {
      throw new Error('Open failed');
    });
  });
  await editorPage.editor.fill('Keep this draft');
  await openNoteMenu(app);
  await window.getByRole('option').first().click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Discard' }).click();
  await expect(window.getByRole('alert')).toContainText('Could not open the note.');
  await expect(editorPage.editor).toBeFocused();
  await expect(editorPage.editor).toContainText('Keep this draft');
  await expect(editorPage.editor).toBeEditable();
  await expect(window.getByRole('main').getByText('Unsaved changes')).toBeVisible();
  await expectNoAccessibilityViolations(window);
});

test('keeps the active option visible across virtual pages in both themes', async ({
  window,
  app,
  editorPage,
}, testInfo) => {
  test.slow(); // Seed 99 notes and navigate both virtual lists with real key presses.
  await expect(editorPage.project).toHaveText('Default project');
  await window.evaluate(async () => {
    for (let i = 0; i < 99; i++)
      await globalThis.window.electronAPI?.saveNote({
        projectId: 'default',
        title: 'Long label '.repeat(8) + String(i),
        markdown: 'meeting',
      });
  });
  await editorPage.editor.fill('meeting');
  await editorPage.editor.press('ControlOrMeta+s');
  await editorPage.saveDialog.getByLabel('Note title').fill('Current');
  await editorPage.saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(window.getByRole('heading', { name: 'Current', level: 2 })).toBeVisible();
  await expect(editorPage.project).toHaveText('Default project');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await window.getByRole('button', { name: 'Dark mode' }).click();
    await openNoteMenu(app);
    const input = window.getByRole('combobox');
    await expect(input).toBeFocused();
    await expect(window.getByRole('option').first()).toHaveAttribute('aria-setsize', '103');
    expect(await window.getByRole('option').count()).toBeLessThanOrEqual(50);
    for (let i = 0; i < 60; i++) await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', 'open-note-option-60');
    const active = window.getByRole('option', { selected: true });
    await expect(active).toHaveId('open-note-option-60');
    await expect(active).toBeInViewport({ ratio: 0.99 });
    expect(
      await window.getByRole('listbox').evaluate((el) => el.scrollWidth === el.clientWidth),
    ).toBe(true);
    await expect(active).toHaveAccessibleName(/Long label .*Project root/);
    await expect(input).toBeFocused();
    await expectNoAccessibilityViolations(window);
    await window.screenshot({ path: testInfo.outputPath('virtual-' + theme + '.png') });
    await input.press('Escape');
  }
});

test('keeps arrow selection while waiting for body matches', async ({
  window,
  editorPage,
}, testInfo) => {
  await expect(editorPage.project).toHaveText('Default project');
  await editorPage.editor.press('ControlOrMeta+o');
  const search = window.getByRole('combobox');
  await expect(search).toBeFocused();
  await search.fill('wri');
  await window.keyboard.press('ArrowDown');
  const active = window.getByRole('option', { selected: true });
  await expect(window.getByRole('option')).toHaveCount(2);
  await expect(active).toHaveId('open-note-option-1');
  await search.press('ArrowUp');
  await expect(active).toHaveId('open-note-option-0');
  await expect(search).toHaveAttribute('aria-activedescendant', 'open-note-option-0');
  await search.press('ArrowDown');
  await expect(active).toHaveId('open-note-option-1');
  await expect(search).toHaveAttribute('aria-activedescendant', 'open-note-option-1');
  await expect(active).toBeInViewport({ ratio: 0.99 });
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('filtered-selection.png') });
  const title = await active.locator('span').first().innerText();
  await search.press('Enter');
  await expect(window.getByRole('heading', { name: title, exact: true, level: 2 })).toBeVisible();
});
