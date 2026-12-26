import { expect, test } from '../fixtures';
import { expectNoAccessibilityViolations } from '../utils/accessibility';

test('user heading styles override the theme and survive reload', async ({
  window,
  editorPage,
}) => {
  await editorPage.editor.fill('# Alpine');
  await editorPage.settings.click();
  const dialog = window.getByRole('dialog', { name: 'Settings' });
  await dialog.getByRole('button', { name: 'Custom CSS' }).click();
  await dialog
    .getByLabel('Workspace stylesheet')
    .fill('.preview h1 { letter-spacing: 6px; color: red; }');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  const heading = window.locator('.preview h1');
  await expect(heading).toHaveCSS('color', 'rgb(255, 0, 0)');
  await window.getByRole('button', { name: 'Dark mode' }).click();
  await expect(heading).toHaveCSS('color', 'rgb(255, 0, 0)');
  await window.reload();
  await editorPage.editor.fill('# Alpine');
  await expect(heading).toHaveCSS('letter-spacing', '6px');
});

test('small windows preserve desktop widths and expose accurate separator values', async ({
  window,
  app,
  editorPage,
}, info) => {
  const label = editorPage.project.locator('.truncate');
  await expect(label).toBeVisible();
  expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const folders = window.getByRole('separator', { name: 'Resize folders' });
  await folders.press('ArrowRight');
  await expect(folders).toHaveAttribute('aria-valuenow', '214');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(800, 600));
  await expect(editorPage.sidebarToggle).toHaveAttribute('aria-expanded', 'false');
  await window.getByRole('button', { name: 'Workspace settings' }).click();
  await window.getByRole('dialog', { name: 'Settings' }).press('Escape');
  await window.screenshot({ path: info.outputPath('compact.png') });
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1360, 860));
  await expect(folders).toHaveAttribute('aria-valuenow', '214');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(800, 600));
  await expect(editorPage.sidebarToggle).toHaveAttribute('aria-expanded', 'false');
  await editorPage.sidebarToggle.click();
  for (const handle of [folders, window.getByRole('separator', { name: 'Resize note list' })]) {
    for (const key of ['End', 'Home', 'ArrowRight']) {
      await handle.press(key);
      await expect
        .poll(() =>
          handle.evaluate(
            (el) =>
              Number(el.getAttribute('aria-valuenow')) -
              Math.round(el.previousElementSibling!.getBoundingClientRect().width),
          ),
        )
        .toBe(0);
      if (key === 'End')
        expect(await handle.getAttribute('aria-valuemax')).toBe(
          await handle.getAttribute('aria-valuenow'),
        );
    }
    await handle.dblclick();
    await expect
      .poll(() =>
        handle.evaluate(
          (el) =>
            Number(el.getAttribute('aria-valuenow')) -
            Math.round(el.previousElementSibling!.getBoundingClientRect().width),
        ),
      )
      .toBe(0);
  }
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1360, 860));
  await expect(folders).toHaveAttribute('aria-valuenow', '204');
});

test('Favorites survives collapse and explains a saved note outside the filter', async ({
  window,
  editorPage,
}) => {
  await editorPage.library.getByRole('button', { name: /^Favorites/ }).click();
  await editorPage.sidebarToggle.click();
  await expect(window.locator('.note-entry')).toHaveCount(0);
  await editorPage.editor.fill('Plain');
  await editorPage.editor.press('ControlOrMeta+s');
  await editorPage.saveDialog.getByLabel('Note title').fill('Hidden');
  await editorPage.saveDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(window.getByText('Open note is outside this filter.')).toBeVisible();
  await window.getByRole('button', { name: 'Favorite', exact: true }).click();
  await expect(window.locator('.note-entry[aria-current=true]')).toHaveAccessibleName('Hidden');
  await expect(window.getByText('Open note is outside this filter.')).toBeHidden();
});

test('tag navigation clears the previous folder and uses the pill color', async ({
  window,
  editorPage,
}) => {
  const create = async (name: string) => {
    await editorPage.library.getByRole('button', { name: 'Create folder' }).click();
    const dialog = window.getByRole('dialog', { name: 'New folder' });
    await dialog.getByLabel('Folder name').fill(name);
    await dialog.getByRole('button', { name: 'Create folder' }).click();
    await expect(dialog).toBeHidden();
  };
  await create('Winter');
  await editorPage.library.getByTitle('Winter').click();
  const tag = editorPage.library.getByRole('button', { name: /^Ideas/ });
  await tag.click();
  const pill = window.locator('.note-entry app-tag-pill').filter({ hasText: 'Ideas' }).first();
  await expect(pill).toBeVisible();
  await expect(tag.locator('.tag-dot')).toHaveCSS(
    'background-color',
    await pill.evaluate((el) => getComputedStyle(el).color),
  );
  await create('Spring');
  await expect(editorPage.library.getByTitle('Spring', { exact: true })).toBeVisible();
});

test('Settings and New note have unambiguous names and save works from preview', async ({
  window,
  editorPage,
}) => {
  await expect(editorPage.settings).toHaveAccessibleName('Settings');
  await expect(window.getByRole('button', { name: /New note/i })).toHaveCount(1);
  await editorPage.editor.fill('# Draft');
  await window.getByRole('button', { name: 'Preview only' }).click();
  await window.locator('.preview').click();
  await window.keyboard.press('ControlOrMeta+s');
  await expect(editorPage.saveDialog).toBeVisible();
});

for (const choice of ['Save a copy', 'Reopen saved version']) {
  test('revision conflict supports ' + choice, async ({ window, editorPage }, info) => {
    await window
      .locator('.note-entry')
      .filter({ hasText: 'Welcome to Noteeditor' })
      .first()
      .click();
    await expect(editorPage.editor).not.toBeEmpty();
    await window.evaluate(async () => {
      const api = globalThis.window.electronAPI!;
      const projectId = (await api.getProjects()).lastProjectId;
      const note = (await api.getExplorer(projectId)).notes.find(
        (n) => n.title === 'Welcome to Noteeditor',
      )!;
      await api.saveNote({
        projectId,
        noteId: note.id,
        expectedRevision: note.revision,
        markdown: 'Remote text',
      });
    });
    await editorPage.editor.fill('Local text');
    await editorPage.editor.press('ControlOrMeta+s');
    const dialog = window.getByRole('dialog', { name: 'Save conflict' });
    await dialog.press('Escape');
    await expect(editorPage.editor).toHaveText('Local text');
    await editorPage.editor.press('ControlOrMeta+s');
    await expect(dialog).toBeVisible();
    await expectNoAccessibilityViolations(window);
    await window.screenshot({ path: info.outputPath('conflict.png') });
    await dialog.getByRole('button', { name: choice }).click();
    if (choice === 'Save a copy') {
      await expect(window.locator('.note-entry[aria-current=true]')).toHaveAccessibleName(
        'Welcome to Noteeditor (copy)',
      );
      await expect(editorPage.editor).toHaveText('Local text');
      await window.getByRole('button', { name: 'Welcome to Noteeditor', exact: true }).click();
    }
    await expect(editorPage.editor).toHaveText('Remote text');
  });
}
