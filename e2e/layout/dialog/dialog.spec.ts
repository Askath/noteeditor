import { expect, test } from '../../fixtures';
import { expectNoAccessibilityViolations } from '../../utils/accessibility';

for (const [name, tabs] of [
  ['Settings', 4],
  ['Open note', 1],
  ['Save note', 2],
] as const) {
  test(`${name} resizes and keeps actions reachable by keyboard`, async ({
    editorPage,
    window,
  }, testInfo) => {
    await expect(editorPage.editor).toBeVisible();
    if (name === 'Settings') {
      if ((await editorPage.sidebarToggle.getAttribute('aria-expanded')) === 'false') {
        await editorPage.sidebarToggle.click();
      }
      await window.getByRole('button', { name, exact: true }).click();
    } else {
      await editorPage.editor.fill('Draft');
      await editorPage.editor.press(name === 'Save note' ? 'ControlOrMeta+s' : 'ControlOrMeta+o');
    }

    const dialog = window.getByRole('dialog', { name });
    await expect(dialog).toBeVisible();
    async function dragCorner(distance: number) {
      const box = (await dialog.boundingBox())!;
      const x = box.x + box.width - 5;
      const y = box.y + box.height - 5;
      await window.mouse.move(x, y);
      await window.mouse.down();
      await window.mouse.move(x + distance, y + distance);
      await window.mouse.up();
    }
    const original = (await dialog.boundingBox())!;
    await dragCorner(35);
    const larger = (await dialog.boundingBox())!;
    expect(larger.width).toBeGreaterThan(original.width);
    expect(larger.height).toBeGreaterThan(original.height);
    await dragCorner(-300);
    const smaller = (await dialog.boundingBox())!;
    expect(smaller.width).toBeLessThan(larger.width);
    expect(smaller.height).toBeLessThan(larger.height);
    expect(
      await dialog.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
      ),
    ).toBe(true);
    const cancel = dialog.getByRole('button', { name: 'Cancel' });
    for (let i = 0; i < tabs; i++) {
      await window.keyboard.press('Tab');
      await expect(dialog.locator(':focus')).toHaveCount(1);
    }
    await expect(cancel).toBeFocused();
    await expect(cancel).toBeInViewport();
    await expectNoAccessibilityViolations(window);
    await window.screenshot({ path: testInfo.outputPath('resized.png') });
    await window.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
  });
}
