import { _electron as electron, type ElectronApplication } from '@playwright/test';
import { expect, test } from '../../fixtures';
import { EditorPage } from '../../pages/editor-page';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

async function clickProjectMenu(app: ElectronApplication, id: 'new-project' | 'open-project') {
  await app.evaluate(({ Menu, BrowserWindow }, id) => {
    const item = Menu.getApplicationMenu()?.getMenuItemById(id);
    if (!item) throw new Error('Project menu item missing');
    const window = BrowserWindow.getAllWindows()[0];
    item.click(undefined, window, window?.webContents);
  }, id);
}

test('creates and opens a project after saving the current draft', async ({
  app,
  window,
  editorPage,
}, testInfo) => {
  await editorPage.editor.fill('Keep this draft');
  await clickProjectMenu(app, 'new-project');
  const dialog = window.getByRole('dialog', { name: 'New project' });
  const name = dialog.getByLabel('Project name');
  await expect(name).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('new-project.png') });
  await name.fill('Default project');
  await dialog.getByRole('button', { name: 'Create project' }).click();
  await expect(dialog.getByRole('alert')).toContainText('already exists');
  await name.fill('Research');
  await dialog.getByRole('button', { name: 'Create project' }).click();

  const unsaved = editorPage.unsavedDialog;
  await unsaved.getByRole('button', { name: 'Save', exact: true }).click();
  const save = editorPage.saveDialog;
  await save.getByLabel('Note title').fill('Original note');
  await save.getByRole('button', { name: 'Save', exact: true }).click();
  const explorer = window.getByRole('complementary', { name: 'Project explorer' });
  await expect(editorPage.project).toHaveText('Research');
  await expect(explorer.getByText('No notes here yet.')).toBeVisible();
  await expect(editorPage.editor).toBeEmpty();

  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('empty.png') });
  await explorer.getByRole('button', { name: 'Start writing' }).click();
  await expect(editorPage.editor).toBeFocused();
  await app.evaluate(({ dialog }) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: ['/example.md'] });
  });
  await explorer.getByRole('button', { name: 'Import Markdown' }).click();
  const confirmation = window.getByRole('dialog', { name: 'Import Markdown' });
  await expect(confirmation).toContainText('example.md');
  await confirmation.press('Escape');
  await clickProjectMenu(app, 'open-project');
  const open = window.getByRole('dialog', { name: 'Open project' });
  await expect(open.getByLabel('Project')).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('open-project.png') });
  await open.getByLabel('Project').selectOption({ label: 'Default project' });
  await open.getByRole('button', { name: 'Open', exact: true }).click();
  await explorer.getByRole('button', { name: /^Original note/ }).click();
  await expect(editorPage.editor).toContainText('Keep this draft');
});

test('preserves the current project on cancel and restores the last opened project on restart', async ({
  dataDir,
}) => {
  const launch = () => electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
  let app = await launch();
  let closedByWindow = false;
  try {
    let window = await app.firstWindow();
    await expect(new EditorPage(window).project).toHaveText('Default project');
    await clickProjectMenu(app, 'new-project');
    const create = window.getByRole('dialog', { name: 'New project' });
    await create.getByLabel('Project name').fill('Research');
    await create.getByRole('button', { name: 'Create project' }).click();
    await expect(new EditorPage(window).project).toHaveText('Research');

    const editorPage = new EditorPage(window);
    await editorPage.editor.fill('Unfinished');
    await clickProjectMenu(app, 'open-project');
    const open = window.getByRole('dialog', { name: 'Open project' });
    await open.getByLabel('Project').selectOption({ label: 'Default project' });
    await open.getByRole('button', { name: 'Open', exact: true }).click();
    await editorPage.unsavedDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(new EditorPage(window).project).toHaveText('Research');
    await expect(editorPage.editor).toContainText('Unfinished');
    await app.close();

    app = await launch();
    window = await app.firstWindow();
    await expect(new EditorPage(window).project).toHaveText('Research');
    await clickProjectMenu(app, 'open-project');
    const project = window.getByRole('dialog', { name: 'Open project' }).getByLabel('Project');
    await expect(project.locator('option:checked')).toHaveText('Research');
    // Only macOS keeps the app menu alive after closing the last window.
    if (process.platform !== 'darwin') {
      const closed = app.waitForEvent('close');
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
      await closed;
      closedByWindow = true;
      return;
    }
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
    await expect
      .poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length))
      .toBe(0);
    const [reopened] = await Promise.all([
      app.waitForEvent('window'),
      clickProjectMenu(app, 'open-project'),
    ]);
    await expect(reopened.getByRole('dialog', { name: 'Open project' })).toBeVisible();
  } finally {
    if (!closedByWindow) await app.close();
  }
});

test('requires confirmation before resetting the development library', async ({
  app,
  window,
  editorPage,
}) => {
  await editorPage.editor.fill('Unsaved draft');
  const reset = (answer: number) =>
    app.evaluate(({ Menu, BrowserWindow, dialog }, answer) => {
      const item = Menu.getApplicationMenu()?.getMenuItemById('reset-library');
      if (!item) throw new Error('Missing development menu');
      const original = dialog.showMessageBoxSync;
      try {
        dialog.showMessageBoxSync = () => answer;
        const win = BrowserWindow.getAllWindows()[0];
        item.click(undefined, win, win.webContents);
      } finally {
        dialog.showMessageBoxSync = original;
      }
    }, answer);
  await reset(0);
  await expect(editorPage.editor).toContainText('Unsaved draft');
  await Promise.all([window.waitForEvent('domcontentloaded'), reset(1)]);
  await expect(editorPage.editor).toContainText('Welcome to Noteeditor');
  const explorer = window.getByRole('complementary', { name: 'Project explorer' });
  await expect(explorer.getByRole('button', { name: /^Keyboard shortcuts/ })).toBeVisible();
  await expect(explorer.getByRole('button', { name: /^How to use Noteeditor/ })).toBeVisible();
  await expectNoAccessibilityViolations(window);
});
