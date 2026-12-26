import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('opens the project explorer to the left of the editor from the toolbar', async ({
  editorPage,
  window,
}) => {
  const footer = window.locator('main footer');
  await expect(footer).toBeVisible();
  const toggle = window
    .getByRole('toolbar', { name: 'Editor toolbar' })
    .getByRole('button', { name: 'Toggle project explorer' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const explorer = window.locator('#project-explorer .explorer-panel');
  await expect(explorer).toBeHidden();
  await toggle.press('Enter');
  await expect(explorer).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await expect(explorer).toBeVisible();
  const explorerBounds = await explorer.boundingBox();
  const editorBounds = await editorPage.editor.boundingBox();
  expect(explorerBounds!.x + explorerBounds!.width).toBeLessThanOrEqual(editorBounds!.x);
  await expect(footer).toHaveCSS('border-top-width', '1px');
  await expect(footer).toContainText('Markdown');
  const bounds = await footer.boundingBox();
  const viewportHeight = await window.evaluate(() => innerHeight);
  expect(bounds!.height).toBe(36);
  expect(bounds!.y + bounds!.height).toBe(viewportHeight);
  await expectNoAccessibilityViolations(window);
});

test('keeps the explorer toggle borderless with a visible keyboard focus ring in both themes', async ({
  window,
}, testInfo) => {
  const toggle = window.getByRole('button', { name: 'Toggle project explorer' });
  await expect(toggle).toHaveCSS('width', '32px');
  await expect(toggle).toHaveCSS('height', '32px');
  const icon = toggle.locator('svg');
  await expect(icon).toHaveCSS('fill', 'none');
  await expect(icon).toHaveCSS('stroke-width', '1.65px');
  const theme = window.getByRole('button', { name: 'Dark mode' });
  for (const mode of ['dark', 'light']) {
    if (mode === 'light') await theme.click();
    await expect(window.locator('html')).toHaveAttribute('data-theme', mode);
    for (const expanded of ['false', 'true']) {
      await toggle.press('Enter');
      await expect(toggle).toHaveAttribute('aria-expanded', expanded);
      await expect(toggle).toHaveCSS('border-width', '0px');
      await expect(toggle).toHaveCSS('outline-style', 'solid');
      await expect(toggle).toHaveCSS('outline-width', '2px');
      await window.getByRole('toolbar', { name: 'Editor toolbar' }).screenshot({
        path: testInfo.outputPath(`toolbar-${mode}-${expanded}.png`),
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
  await expect(panel.locator('.explorer-panel')).toBeVisible();
  await toggle.press('Enter');
  await expect(panel.locator('.explorer-panel')).toBeHidden();
  await expect(toggle).toBeFocused();
});
