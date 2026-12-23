import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('shows an empty white footer at the bottom of the editor', async ({ window }) => {
  const footer = window.locator('main footer');
  await expect(footer).toBeVisible();
  await expect(footer).toBeEmpty();
  await expect(footer).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const bounds = await footer.boundingBox();
  const viewportHeight = await window.evaluate(() => innerHeight);
  expect(bounds!.height).toBe(32);
  expect(bounds!.y + bounds!.height).toBe(viewportHeight);
  await expectNoAccessibilityViolations(window);
});
