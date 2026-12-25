import { expect, test } from '../fixtures';

test('uses pointer cursors only on enabled buttons across the workspace', async ({
  window,
  editorPage,
}) => {
  await expect(editorPage.newNote).toHaveCSS('cursor', 'pointer');
  await editorPage.sidebarToggle.click();
  const settings = window.getByRole('button', { name: 'Settings', exact: true });
  await expect(settings).toHaveCSS('cursor', 'pointer');
  const explorer = window.getByRole('button', { name: 'Toggle project explorer' });
  if ((await explorer.getAttribute('aria-expanded')) === 'false') await explorer.click();
  await expect(window.getByRole('button', { name: 'New folder' })).toHaveCSS('cursor', 'pointer');
  await settings.click();
  const save = window.getByRole('dialog').getByRole('button', { name: 'Save' });
  await expect(save).toHaveCSS('cursor', 'pointer');
  await window.getByLabel('Font size').fill('9');
  await expect(save).toBeDisabled();
  await expect(save).not.toHaveCSS('cursor', 'pointer');
  await expect(save).toHaveCSS('opacity', '0.5');
});
