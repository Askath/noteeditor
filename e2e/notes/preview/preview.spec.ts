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
