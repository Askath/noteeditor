import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('launches the application without accessibility violations', async ({
  window,
  editorPage,
}, testInfo) => {
  const toggle = editorPage.sidebarToggle;
  const editor = editorPage.editor;
  const sidebar = editorPage.library;
  const panel = window.locator('app-sidebar');
  const project = editorPage.project;
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toHaveCSS('width', '204px');
  await expect(project).toHaveText('Default project');
  await expect(sidebar.getByRole('button', { name: 'Ideas 1', exact: true })).toBeVisible();
  await expect(
    sidebar.getByRole('button', { name: 'Getting started 3', exact: true }),
  ).toBeVisible();
  await expect(
    window.getByRole('heading', { name: 'Noteeditor workspace', level: 1 }),
  ).toBeAttached();
  await expect(sidebar.getByRole('separator', { name: 'Resize folders' })).toBeVisible();
  await expect(
    window
      .getByRole('complementary', { name: 'Project explorer' })
      .getByRole('separator', { name: 'Resize note list' }),
  ).toBeVisible();
  await expect(sidebar.getByRole('button', { name: 'New note', exact: true })).toHaveCount(0);
  await expect(editorPage.newNote).toBeVisible();
  const toolbar = window.getByRole('toolbar', { name: 'Editor toolbar' });
  await expect(toolbar.getByRole('button', { name: 'Toggle sidebar' })).toBeVisible();
  await expect(toggle).toHaveCSS('width', '32px');
  if (process.platform === 'darwin') {
    await expect(sidebar).toHaveCSS('app-region', 'drag');
    await expect(window.locator('app-toolbar')).toHaveCSS('app-region', 'drag');
    await expect(toggle).toHaveCSS('app-region', 'no-drag');
    expect((await project.boundingBox())!.y).toBeGreaterThanOrEqual(47);
  }
  await expectNoAccessibilityViolations(window);
  const expandedWidth = (await editor.boundingBox())!.width;
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toHaveCSS('width', '0px');
  await expect(sidebar).toBeHidden();
  await expect.poll(async () => (await editor.boundingBox())!.width).toBeGreaterThan(expandedWidth);
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(async () => (await editor.boundingBox())!.width).toBeCloseTo(expandedWidth, 0);
  await sidebar.getByRole('button', { name: 'Recent', exact: true }).click();
  await expect(
    sidebar.getByRole('region', { name: 'Recent files' }).getByText('Welcome to Noteeditor'),
  ).toBeVisible();
  await window.screenshot({ path: testInfo.outputPath('new-note-toolbar.png') });
  await expect(editor).toBeVisible();
  await editor.fill('# A note');
  await expect(editor).toContainText('# A note');

  await expectNoAccessibilityViolations(window);
});

test('keeps the sidebar toggle clear of the note title while animating', async ({
  window,
  editorPage,
}) => {
  const toggle = editorPage.sidebarToggle;
  for (const expanded of [false, true]) {
    // Freeze transitions at the DOM update, before a slow Playwright round trip
    // can outlast the 200 ms animation.
    await toggle.evaluate((button) => {
      const observer = new MutationObserver(() => {
        observer.disconnect();
        for (const animation of document.getAnimations()) {
          if (animation instanceof CSSTransition && animation.transitionProperty === 'width') {
            animation.pause();
          }
        }
      });
      observer.observe(button, { attributes: true, attributeFilter: ['aria-expanded'] });
    });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', String(expanded));
    await expect
      .poll(() =>
        window
          .locator('app-sidebar')
          .evaluate((panel) =>
            panel
              .getAnimations()
              .some(
                (animation) =>
                  animation instanceof CSSTransition && animation.transitionProperty === 'width',
              ),
          ),
      )
      .toBe(true);
    for (const time of [20, 100, 180]) {
      await window.evaluate((currentTime) => {
        for (const animation of document.getAnimations()) {
          if (animation instanceof CSSTransition && animation.transitionProperty === 'width') {
            animation.currentTime = currentTime;
          }
        }
      }, time);
      const button = await toggle.boundingBox();
      const title = await window.getByRole('heading', { name: 'Untitled' }).boundingBox();
      expect(title!.y).toBeGreaterThanOrEqual(button!.y + button!.height);
    }
    await window.evaluate(() => {
      for (const animation of document.getAnimations()) {
        if (animation instanceof CSSTransition && animation.transitionProperty === 'width') {
          animation.finish();
        }
      }
    });
  }
});

test('shows sidebar hover feedback distinct from keyboard focus in both themes', async ({
  window,
  editorPage,
}) => {
  const toggle = editorPage.sidebarToggle;
  await window.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.press('Enter');
  const settings = editorPage.settings;
  for (const theme of ['dark', 'light']) {
    await expect(window.locator('html')).toHaveAttribute('data-theme', theme);
    for (const button of [toggle, settings, toggle]) {
      await button.hover();
      const background = await button.evaluate(
        (el) => getComputedStyle(el.closest('aside, [role=toolbar]')!).backgroundColor,
      );
      await expect(button).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(button).not.toHaveCSS('background-color', background);
      await button.press('Tab');
      await window.keyboard.press('Shift+Tab');
      await expect(button).toBeFocused();
      await expect(button).toHaveCSS('outline-width', '2px');
      if (button === toggle) await button.press('Enter');
    }
    if (theme === 'dark') await window.getByRole('button', { name: 'Dark mode' }).click();
  }
});
