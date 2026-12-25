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
  await expect(footer).toHaveCSS('background-color', 'rgb(45, 42, 46)');
  const bounds = await footer.boundingBox();
  const viewportHeight = await window.evaluate(() => innerHeight);
  expect(bounds!.height).toBe(44);
  expect(bounds!.y + bounds!.height).toBe(viewportHeight);
  await expectNoAccessibilityViolations(window);
});

test('keeps the explorer border distinct from keyboard focus in both themes', async ({
  window,
}, testInfo) => {
  const toggle = window.getByRole('button', { name: 'Toggle project explorer' });
  await expect(toggle).toHaveCSS('width', '28px');
  await expect(toggle).toHaveCSS('height', '28px');
  const icon = toggle.locator('svg');
  await expect(icon).toHaveCSS('fill', 'none');
  await expect(icon).toHaveCSS('stroke-width', '1.5px');
  const theme = window.getByRole('button', { name: 'Dark mode' });
  for (const mode of ['dark', 'light']) {
    if (mode === 'light') await theme.click();
    await expect(window.locator('html')).toHaveAttribute('data-theme', mode);
    const border = await theme.evaluate((button) => getComputedStyle(button).border);
    for (const expanded of ['true', 'false']) {
      await toggle.press('Enter');
      await expect(toggle).toHaveAttribute('aria-expanded', expanded);
      await expect(toggle).toHaveCSS('border', border);
      await expect(toggle).toHaveCSS('outline-width', '2px');
      await window.locator('main footer').screenshot({
        path: testInfo.outputPath(`footer-${mode}-${expanded}.png`),
      });
    }
  }
});

test('keeps focus on the explorer toggle and respects reduced motion', async ({ window }) => {
  const toggle = window.getByRole('button', { name: 'Toggle project explorer' });
  const panel = window.locator('#project-explorer');
  await window.emulateMedia({ reducedMotion: 'no-preference' });
  await toggle.press('Enter');
  await expect(toggle).toBeFocused();
  await expect(panel).toHaveCSS('transition-property', 'width');
  await window.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.press('Enter');
  await expect(toggle).toBeFocused();
  await expect(panel).toHaveCSS('transition-property', 'none');
  await expect(panel.locator('aside')).toBeHidden();
});
