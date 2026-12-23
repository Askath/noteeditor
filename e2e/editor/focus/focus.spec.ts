import { expect, test } from '../../fixtures';

test('focuses the editor without an outline when clicked', async ({ window, editorPage }) => {
  await editorPage.editor.click();
  await expect(editorPage.editor).toBeFocused();
  await expect(window.locator('.cm-editor')).toHaveCSS('outline-style', 'none');
});
