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
  await expect(window.locator('main > header')).toHaveCSS('border-bottom-width', '1px');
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
  await expect(preview.locator('.preview')).toHaveText('New note');
});

test('renders Mermaid diagrams and styled Markdown blocks', async ({
  window,
  editorPage,
}, testInfo) => {
  const markdown = [
    '```mermaid',
    'flowchart TD',
    '  UI[Angular interface] --> IPC[Electron preload / IPC]',
    '  IPC --> DB[SQLite database]',
    '```',
    '',
    '```javascript',
    `const longLine = '${'x'.repeat(180)}';`,
    'const answer = 42;',
    '```',
    '',
    '- [x] Done',
    '- [ ] Pending',
  ].join('\n');
  await editorPage.editor.fill(markdown);

  const preview = window.getByRole('region', { name: 'Markdown preview' });
  await expect(preview.locator('.mermaid-diagram svg')).toBeVisible();
  await expect(preview.getByText('Diagram source')).toBeVisible();
  const codeBlock = preview.locator('pre.code-block').last();
  await expect(codeBlock.locator('.hljs-keyword')).toHaveCount(2);
  expect(await codeBlock.evaluate((block) => block.scrollWidth > block.clientWidth)).toBe(true);
  const tasks = preview.locator('input[type="checkbox"]');
  await expect(tasks).toHaveCount(2);
  await expect(tasks.nth(0)).toBeDisabled();
  await expect(tasks.nth(1)).toBeDisabled();
  await expectNoAccessibilityViolations(window);
  await testInfo.attach('styled preview', {
    body: await window.screenshot(),
    contentType: 'image/png',
  });
});

test('switches views with shortcuts from editor and preview', async ({ window, editorPage }) => {
  const editor = editorPage.editor;
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await editor.fill('# Shortcut note');
  await expect(preview).toBeVisible();
  await editor.press(`${modifier}+e`);
  await expect(preview).toBeHidden();
  await expect(editor).toBeFocused();
  await editor.press(`${modifier}+e`);
  await expect(editor).toBeHidden();
  await expect(preview).toBeVisible();
  await expect(window.locator('app-preview')).toBeFocused();
  await expect(window.locator('app-preview')).toHaveCSS('outline-style', 'none');
  await window.keyboard.press(`${modifier}+e`);
  await expect(editor).toBeFocused();
  await editor.press(`${modifier}+p`);
  await expect(preview).toBeVisible();
  await expect(editor).toBeFocused();
  await editor.press(`${modifier}+e`);
  await editor.press(`${modifier}+e`);
  await window.keyboard.press(`${modifier}+p`);
  await expect(editor).toBeFocused();
  await expect(preview).toBeVisible();
  await expect(editor).toContainText('# Shortcut note');
  await expectNoAccessibilityViolations(window);

  await window.getByRole('button', { name: 'Editor only' }).focus();
  await window.keyboard.press(`${modifier}+e`);
  await expect(preview).toBeVisible();
  await editor.focus();
  await editor.press(`${modifier}+s`);
  await expect(editorPage.saveDialog).toBeVisible();
  await window.keyboard.press(`${modifier}+e`);
  await expect(editorPage.saveDialog).toBeVisible();
  await expect(preview).toBeVisible();
});

test('synchronizes scrolling by matching Markdown blocks in both directions', async ({
  app,
  window,
  editorPage,
}, testInfo) => {
  test.slow(); // Render the long fixture twice and verify both directions after reflow.
  const editor = editorPage.editor;
  const editorScroller = window.locator('.cm-scroller');
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  const content = Array.from(
    { length: 36 },
    (_, index) =>
      `## Section ${index + 1}\n\n${'Long paragraph content. '.repeat(18)}\n\n` +
      '- List item\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n```text\nCode example\n```',
  ).join('\n\n');
  await editor.fill(content);
  await expect(preview.getByRole('heading', { name: 'Section 36' })).toBeVisible();
  const divider = window.getByRole('separator', { name: 'Resize preview' });
  const box = (await divider.boundingBox())!;
  const width = (await preview.boundingBox())!.width;
  await window.mouse.move(box.x + box.width / 2, box.y + 20);
  await window.mouse.down();
  await window.mouse.move(box.x + 70, box.y + 20);
  await window.mouse.up();
  await expect.poll(async () => (await preview.boundingBox())!.width).toBeLessThan(width);
  await divider.press('ArrowLeft');
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('split.png') });
  await editor.focus();
  await expect
    .poll(() => editorScroller.evaluate((element) => element.scrollHeight))
    .toBeGreaterThan(600);

  const nearestEditorSection = () =>
    editorScroller.evaluate((scroller) => {
      const top = scroller.getBoundingClientRect().top;
      const headings = [...scroller.querySelectorAll('.cm-line')]
        .map((line) => ({
          text: line.textContent ?? '',
          distance: Math.abs(line.getBoundingClientRect().top - top),
        }))
        .filter((line) => /Section \d+/.test(line.text));
      return Number(
        headings.sort((left, right) => left.distance - right.distance)[0].text.match(/\d+/)?.[0],
      );
    });
  const nearestPreviewSection = () =>
    preview.evaluate((pane) => {
      const top = pane.getBoundingClientRect().top;
      const headings = [...pane.querySelectorAll('h2')]
        .map((heading) => ({
          text: heading.textContent ?? '',
          distance: Math.abs(heading.getBoundingClientRect().top - top),
        }))
        .filter((heading) => /Section \d+/.test(heading.text));
      return Number(
        headings.sort((left, right) => left.distance - right.distance)[0].text.match(/\d+/)?.[0],
      );
    });

  const expectAligned = async () => {
    await expect
      .poll(async () => Math.abs((await nearestEditorSection()) - (await nearestPreviewSection())))
      .toBeLessThanOrEqual(1);
  };
  await editorScroller.evaluate((element) => {
    element.scrollTop = element.scrollHeight * 0.55;
  });
  await expectAligned();
  await expect(editor).toBeFocused();

  await preview.focus();
  await window.keyboard.press('Home');
  await expect.poll(() => editorScroller.evaluate((pane) => pane.scrollTop)).toBe(0);
  await preview.evaluate((pane) => {
    pane.scrollTop = pane.scrollHeight * 0.3;
  });
  await expectAligned();
  await expect(preview).toBeFocused();

  await window.getByRole('button', { name: 'Preview only' }).click();
  await expect(editor).toBeHidden();
  await preview.evaluate((pane) => {
    pane.scrollTop = pane.scrollHeight * 0.65;
  });
  await window.getByRole('button', { name: 'Side-by-side' }).click();
  await expectAligned();

  await editorPage.sidebarToggle.click();
  await expectAligned();
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(960, 680));
  await expect.poll(() => window.evaluate(() => innerWidth)).toBe(960);
  await expectAligned();

  await editor.fill(`# Inserted heading\n\n${content}`);
  await expect(preview.getByRole('heading', { name: 'Inserted heading' })).toBeVisible();
  await expectAligned();
  await expectNoAccessibilityViolations(window);
  await testInfo.attach('synchronized preview', {
    body: await window.screenshot(),
    contentType: 'image/png',
  });

  await editorScroller.evaluate((pane) => {
    pane.scrollTop = pane.scrollHeight;
  });
  await expect
    .poll(() => preview.evaluate((pane) => pane.scrollHeight - pane.clientHeight - pane.scrollTop))
    .toBeLessThan(1);
  await editorPage.newNote.click();
  await editorPage.unsavedDialog.getByRole('button', { name: 'Discard' }).click();
  await expect(preview).toBeEmpty();
  await expect.poll(() => editorScroller.evaluate((pane) => pane.scrollTop)).toBe(0);
});

test('selects editor, side-by-side, and preview views from the centered control', async ({
  window,
  editorPage,
}) => {
  const editor = editorPage.editor;
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  await editor.fill('# Kept note');
  await expect(preview.getByRole('heading', { name: 'Kept note' })).toBeVisible();
  const group = window.getByRole('group', { name: 'Editor view' });
  const editorButton = group.getByRole('button', { name: 'Editor only' });
  const splitButton = group.getByRole('button', { name: 'Side-by-side' });
  const previewButton = group.getByRole('button', { name: 'Preview only' });
  await expect(splitButton).toHaveAttribute('aria-pressed', 'true');
  const groupBox = await group.boundingBox();
  expect(groupBox!.y).toBe(12);
  const createBox = await editorPage.newNote.boundingBox();
  const theme = window.getByRole('button', { name: 'Dark mode' });
  const checkToolbar = async () => {
    const center = await group.boundingBox();
    const main = await window.locator('main').boundingBox();
    expect(Math.abs(center!.x + center!.width / 2 - main!.x - main!.width / 2)).toBeLessThan(2);
    for (const button of [editorPage.newNote, editorButton, splitButton, previewButton, theme]) {
      const box = await button.boundingBox();
      const segment = [editorButton, splitButton, previewButton].includes(button);
      expect(box!.width).toBe(segment ? 38 : 32);
      expect(box!.height).toBe(segment ? 29 : 32);
      expect(box!.y + box!.height / 2).toBeCloseTo(center!.y + center!.height / 2, 0);
      const icon = button.locator('svg');
      await expect(icon).toHaveCSS('width', '17px');
      await expect(icon).toHaveCSS('height', '17px');
      await expect(icon).toHaveCSS('fill', 'none');
      await expect(icon).toHaveCSS('stroke-width', '1.5px');
    }
  };
  await checkToolbar();
  expect(createBox!.x + createBox!.width).toBeLessThan(groupBox!.x);
  if (process.platform === 'darwin') {
    await expect(window.locator('app-view-switcher')).toHaveCSS('app-region', 'no-drag');
    await expect(editorPage.newNote).toHaveCSS('app-region', 'no-drag');
  }
  await window.emulateMedia({ reducedMotion: 'reduce' });
  await editorPage.sidebarToggle.click();
  await checkToolbar();
  await editorButton.click();
  await checkToolbar();
  await expect(editor).toBeVisible();
  await expect(preview).toBeHidden();
  await expect(editorButton).toHaveAttribute('aria-pressed', 'true');
  await expectNoAccessibilityViolations(window);
  await previewButton.focus();
  await previewButton.press('Enter');
  await checkToolbar();
  await expect(editor).toBeHidden();
  await expect(preview.getByRole('heading', { name: 'Kept note' })).toBeVisible();
  await expect(previewButton).toBeFocused();
  await expectNoAccessibilityViolations(window);
  await splitButton.click();
  await expect(editor).toBeVisible();
  await expect(editor).toContainText('# Kept note');
  await expect(preview).toBeVisible();
  await expect(splitButton).toHaveAttribute('aria-pressed', 'true');
  await expectNoAccessibilityViolations(window);
});

test('previews YAML front matter in both themes', async ({ window, editorPage }, testInfo) => {
  await editorPage.editor.fill("---\ntest: 'test'\ntags: [ideas, work]\n---\n# Notes");
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  await expect(preview.locator('.front-matter .hljs-attr').first()).toHaveText('test:');
  await expect(preview.locator('hr, h2')).toHaveCount(0);
  for (const theme of ['dark', 'light']) {
    await expect(window.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(preview.locator('.front-matter')).toBeVisible();
    await expectNoAccessibilityViolations(window);
    await preview.screenshot({ path: testInfo.outputPath('front-matter-' + theme + '.png') });
    if (theme === 'dark') await window.getByRole('button', { name: 'Dark mode' }).click();
  }
});

test('zooms only the preview with buttons and Command-wheel', async ({
  window,
  editorPage,
}, testInfo) => {
  await editorPage.editor.fill('# Zoom test');
  const preview = window.getByRole('region', { name: 'Markdown preview' });
  const controls = window.getByRole('toolbar').getByRole('group', { name: 'Preview zoom' });
  await expect(preview.getByRole('group', { name: 'Preview zoom' })).toHaveCount(0);
  const font = () => editorPage.editor.evaluate((el) => getComputedStyle(el).fontSize);
  const initial = await font();
  await controls.getByRole('button', { name: 'Zoom in' }).click();
  await expect(preview.locator('.preview')).toHaveCSS('zoom', '1.1');
  await preview.dispatchEvent('wheel', { metaKey: true, deltaY: 10 });
  await expect(preview.locator('.preview')).toHaveCSS('zoom', '1');
  await controls.getByRole('button', { name: 'Zoom out' }).click();
  await expect(preview.locator('.preview')).toHaveCSS('zoom', '0.9');
  expect(await font()).toBe(initial);
  await expectNoAccessibilityViolations(window);
  await window.screenshot({ path: testInfo.outputPath('zoom.png') });
  await controls.getByRole('button', { name: /Reset zoom/ }).click();
  await expect(preview.locator('.preview')).toHaveCSS('zoom', '1');
});
