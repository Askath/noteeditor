import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('opens the project explorer to the left of the editor from the footer', async ({
  editorPage,
  window,
}) => {
  const footer = window.locator('main footer');
  await expect(footer).toBeVisible();
  const toggle = footer.getByRole('button', { name: 'Toggle project explorer' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const explorer = window.getByRole('complementary', {
    name: 'Project explorer',
    includeHidden: true,
  });
  await expect(explorer).toBeHidden();
  await toggle.press('Enter');
  await expect(explorer).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await expect(explorer).toBeVisible();
  const explorerBounds = await explorer.boundingBox();
  const editorBounds = await editorPage.editor.boundingBox();
  expect(explorerBounds!.x + explorerBounds!.width).toBeLessThanOrEqual(editorBounds!.x);
  await expect(footer).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const bounds = await footer.boundingBox();
  const viewportHeight = await window.evaluate(() => innerHeight);
  expect(bounds!.height).toBe(32);
  expect(bounds!.y + bounds!.height).toBe(viewportHeight);
  await expectNoAccessibilityViolations(window);
});
