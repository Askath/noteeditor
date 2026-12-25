import { _electron as electron } from '@playwright/test';
import { EditorPage } from '../../pages/editor-page';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('imports into a selected project and defaults to it on the next import', async ({
  app,
  dataDir,
  editorPage,
  window,
}) => {
  const source = join(dataDir, 'External.md');
  await writeFile(source, '# External');
  await expect(window.locator('#project-explorer h2')).toHaveText('Default project');
  await app.evaluate(
    ({ app }, filename) => {
      const { DatabaseSync } = process.getBuiltinModule('node:sqlite')!;
      const db = new DatabaseSync(filename);
      db.prepare('INSERT INTO projects (id, name) VALUES (?, ?)').run('work', 'Work');
      db.close();
      app.emit(
        'open-file',
        { preventDefault() {} },
        filename.replace('notes.sqlite', 'External.md'),
      );
    },
    join(dataDir, 'notes.sqlite'),
  );
  const dialog = window.getByRole('dialog', { name: 'Import Markdown' });
  const project = dialog.getByLabel('Project');
  await expect(project).toHaveValue('default');
  await expectNoAccessibilityViolations(window);
  await project.selectOption('work');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(editorPage.editor).toContainText('External');
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();
  const explorer = window.getByRole('complementary', { name: 'Project explorer' });
  await expect(explorer.getByRole('heading', { name: 'Work' })).toBeVisible();
  await expect(explorer.getByRole('button', { name: /^External/ })).toHaveCount(1);
  await expectNoAccessibilityViolations(window);
  await editorPage.editor.fill('Unsaved text');
  await app.evaluate(({ app }, filename) => {
    app.emit('open-file', { preventDefault() {} }, filename);
  }, source);
  await expect(project).toHaveValue('work');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(editorPage.editor).toContainText('Unsaved text');
  await expect(explorer.getByRole('button', { name: /^External/ })).toHaveCount(1);
  await app.evaluate(({ app }, filename) => {
    app.emit('open-file', { preventDefault() {} }, filename);
  }, source);
  await expect(project).toHaveValue('work');
  await project.selectOption('default');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(editorPage.editor).toContainText('External');
  await expect(explorer.getByRole('heading', { name: 'Default project' })).toBeVisible();
  expect(
    await app.evaluate(({ app }) => {
      const { DatabaseSync } = process.getBuiltinModule('node:sqlite')!;
      const db = new DatabaseSync(app.getPath('userData') + '/notes.sqlite');
      try {
        return db
          .prepare('SELECT markdown FROM notes WHERE project_id = ? AND title = ?')
          .get('work', 'External')?.markdown;
      } finally {
        db.close();
      }
    }),
  ).toBe('Unsaved text');
  expect(await readFile(source, 'utf8')).toBe('# External');
});

test('uses the native picker and handles queued imports one at a time', async ({
  app,
  dataDir,
  editorPage,
  window,
}, testInfo) => {
  const first = join(dataDir, 'Picker.markdown');
  const second = join(dataDir, 'Finder.md');
  await writeFile(first, '# Picker copy');
  await writeFile(second, '# Finder copy');
  await app.evaluate(
    ({ app, dialog, Menu, BrowserWindow }, { first, second }) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [first] });
      const item = Menu.getApplicationMenu()?.getMenuItemById('import-markdown');
      if (!item) throw new Error('Import menu item missing');
      item.click(undefined, BrowserWindow.getAllWindows()[0], undefined);
      // Append Finder's request once the picker has returned.
      setImmediate(() => app.emit('open-file', { preventDefault() {} }, second));
    },
    { first, second },
  );
  const dialog = window.getByRole('dialog', { name: 'Import Markdown' });
  await expect(dialog.getByText('Picker.markdown')).toBeVisible();
  await window.screenshot({ path: testInfo.outputPath('import-dialog.png') });
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog.getByText('Finder.md')).toBeVisible();
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(editorPage.editor).toContainText('Finder copy');
  await window.getByRole('button', { name: 'Toggle project explorer' }).click();
  const explorer = window.getByRole('complementary', { name: 'Project explorer' });
  await expect(explorer.getByRole('button', { name: /^Finder/ })).toHaveCount(1);
  await expect(explorer.getByRole('button', { name: /^Picker/ })).toHaveCount(0);
  await window.screenshot({ path: testInfo.outputPath('project-explorer.png') });
});

test('restores the last project and reopens its notes after restart', async ({ dataDir }) => {
  const source = join(dataDir, 'Reopen.md');
  await writeFile(source, '---\ntags: [Reference, Reading]\n---\n# Reopen');
  const launch = () => electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
  let app = await launch();
  try {
    let window = await app.firstWindow();
    await expect(window.locator('#project-explorer h2')).toHaveText('Default project');
    await app.evaluate(
      ({ app }, { filename, source }) => {
        const { DatabaseSync } = process.getBuiltinModule('node:sqlite')!;
        const db = new DatabaseSync(filename);
        db.prepare('INSERT INTO projects (id, name) VALUES (?, ?)').run('work', 'Work');
        db.close();
        app.emit('open-file', { preventDefault() {} }, source);
      },
      { filename: join(dataDir, 'notes.sqlite'), source },
    );
    let dialog = window.getByRole('dialog', { name: 'Import Markdown' });
    await dialog.getByLabel('Project').selectOption('work');
    await dialog.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(new EditorPage(window).editor).toContainText('Reopen');
    await app.close();

    app = await launch();
    window = await app.firstWindow();
    const editor = new EditorPage(window).editor;
    await expect(editor).toContainText('Reopen');
    await window.getByRole('button', { name: 'Toggle project explorer' }).click();
    await expect(window.getByRole('heading', { name: 'Work' })).toBeVisible();
    await expect(window.locator('main > header app-tag-pill')).toHaveText(['Reference', 'Reading']);
    await window.getByRole('button', { name: /^Reopen/ }).click();
    await expect(editor).toContainText('Reopen');
    await app.evaluate(({ app }, source) => {
      app.emit('open-file', { preventDefault() {} }, source);
    }, source);
    dialog = window.getByRole('dialog', { name: 'Import Markdown' });
    await expect(dialog.getByLabel('Project')).toHaveValue('work');
  } finally {
    await app.close();
  }
});

test('canceling the save title releases only the current import', async ({
  app,
  dataDir,
  editorPage,
  window,
}) => {
  const first = join(dataDir, 'First.md');
  const second = join(dataDir, 'Second.md');
  await writeFile(first, '# First');
  await writeFile(second, '# Second');
  await expect(window.locator('#project-explorer h2')).toHaveText('Default project');
  await editorPage.editor.fill('Keep this draft');
  await app.evaluate(
    ({ app }, files) => {
      for (const file of files) app.emit('open-file', { preventDefault() {} }, file);
    },
    [first, second],
  );
  const dialog = window.getByRole('dialog', { name: 'Import Markdown' });
  await expect(dialog.getByText('First.md')).toBeVisible();
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(window.getByRole('dialog')).toHaveCount(1);
  await editorPage.saveDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog.getByText('Second.md')).toBeVisible();
  await expect(window.getByRole('dialog')).toHaveCount(1);
  await expectNoAccessibilityViolations(window);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(editorPage.editor).toContainText('Keep this draft');
  await expect(editorPage.editor).toBeFocused();
});
