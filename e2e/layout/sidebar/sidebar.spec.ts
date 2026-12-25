import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

test('launches the application without accessibility violations', async ({
  window,
  editorPage,
}, testInfo) => {
  const toggle = editorPage.sidebarToggle;
  const editor = editorPage.editor;
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(window.locator('app-sidebar')).toHaveCSS('width', '0px');
  if (process.platform === 'darwin') {
    await expect(window.locator('.titlebar')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  await expect(editorPage.newNote).toBeVisible();
  await expectNoAccessibilityViolations(window);
  const toggleBox = await toggle.boundingBox();
  const editorBox = await editor.boundingBox();
  expect(toggleBox!.width).toBe(32);
  expect(toggleBox!.x + toggleBox!.width).toBeLessThanOrEqual(editorBox!.x);
  const collapsedWidth = editorBox!.width;
  await toggle.focus();
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const sidebar = window.getByRole('complementary');
  await expect
    .poll(async () => {
      const button = await toggle.boundingBox();
      const panel = await sidebar.boundingBox();
      return button!.x >= panel!.x && button!.x + button!.width <= panel!.x + panel!.width;
    })
    .toBe(true);
  await expect.poll(async () => (await editor.boundingBox())!.width).toBeLessThan(collapsedWidth);
  const titlebar = window.locator('.titlebar');
  if (process.platform === 'darwin') {
    await expect(titlebar).toBeVisible();
    await expect(titlebar).toHaveCSS('height', '48px');
    await expect(titlebar).toHaveCSS('app-region', 'drag');
    await expect(titlebar).toHaveCSS('background-image', 'none');
    await expect(titlebar).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const sidebarBox = await sidebar.boundingBox();
    const titleBox = await sidebar.getByRole('heading', { name: 'Noteeditor' }).boundingBox();
    expect(sidebarBox?.x).toBe(0);
    expect(sidebarBox?.y).toBe(0);
    expect(titleBox!.y).toBeGreaterThanOrEqual(48);
  } else {
    await expect(titlebar).toHaveCount(0);
  }
  await expect(sidebar.getByRole('heading', { name: 'Noteeditor', level: 1 })).toBeVisible();
  const buttonBox = await toggle.boundingBox();
  const headingBox = await sidebar
    .getByRole('heading', { name: 'Noteeditor', level: 1 })
    .boundingBox();
  expect(headingBox!.x).toBeGreaterThan(buttonBox!.x + buttonBox!.width);
  expect(
    Math.abs(headingBox!.y + headingBox!.height / 2 - buttonBox!.y - buttonBox!.height / 2),
  ).toBeLessThan(3);
  await expect(sidebar.getByRole('heading', { name: 'Recent files' })).toBeVisible();
  await expect(sidebar.getByRole('heading', { name: 'Most common tags' })).toBeVisible();
  await expect(sidebar.getByText('Welcome to Noteeditor')).toBeVisible();
  await expect(sidebar.getByText('Ideas')).toBeVisible();
  await expect(sidebar.getByRole('button', { name: 'New note' })).toHaveCount(0);
  const create = window.getByRole('toolbar').getByRole('button', { name: 'New note' });
  await expect(create).toBeVisible();
  const panel = window.locator('app-sidebar');
  await expect(panel).toHaveCSS('width', '256px');
  const sidebarBox = await panel.boundingBox();
  const createBox = await create.boundingBox();
  expect(createBox!.x).toBeCloseTo(sidebarBox!.x + sidebarBox!.width + 8, 0);
  await window.screenshot({ path: testInfo.outputPath('new-note-toolbar.png') });
  await expect(editor).toBeVisible();
  await editor.fill('# A note');
  await expect(editor).toContainText('# A note');

  await expectNoAccessibilityViolations(window);
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(editorPage.newNote).toBeVisible();
  await expect.poll(async () => (await editor.boundingBox())!.width).toBeCloseTo(collapsedWidth, 0);
});

test('keeps the sidebar toggle clear of the note title while animating', async ({
  window,
  editorPage,
}) => {
  const toggle = editorPage.sidebarToggle;
  for (const expanded of [true, false]) {
    // Freeze transitions at the DOM update, before a slow Playwright round trip
    // can outlast the 200 ms animation.
    await toggle.evaluate((button) => {
      const observer = new MutationObserver(() => {
        observer.disconnect();
        for (const animation of document.getAnimations()) {
          if (
            animation instanceof CSSTransition &&
            ['width', 'color'].includes(animation.transitionProperty)
          ) {
            animation.pause();
          }
        }
      });
      observer.observe(button, { attributes: true, attributeFilter: ['aria-expanded'] });
    });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', String(expanded));
    const transitions = await window.evaluate(() => {
      const properties = document
        .getAnimations()
        .flatMap((animation) =>
          animation instanceof CSSTransition ? [animation.transitionProperty] : [],
        );
      return {
        width: properties.filter((name) => name === 'width').length,
        color: properties.includes('color'),
      };
    });
    expect(transitions).toEqual({ width: 2, color: true });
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
      expect(title!.x).toBeGreaterThanOrEqual(button!.x + button!.width);
    }
    await window.evaluate(() => {
      for (const animation of document.getAnimations()) {
        if (
          animation instanceof CSSTransition &&
          ['width', 'color'].includes(animation.transitionProperty)
        ) {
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
  const settings = window.getByRole('button', { name: 'Settings', exact: true });
  for (const theme of ['dark', 'light']) {
    await expect(window.locator('html')).toHaveAttribute('data-theme', theme);
    for (const button of [toggle, settings, toggle]) {
      await button.hover();
      const background = await window
        .locator(
          button === settings || (await toggle.getAttribute('aria-expanded')) === 'true'
            ? 'app-sidebar'
            : 'body',
        )
        .evaluate((el) => getComputedStyle(el).backgroundColor);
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
