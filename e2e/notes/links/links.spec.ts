import { expect, test } from '../../fixtures';

test('opens external links in the default browser without navigating the app', async ({
  app,
  window,
  editorPage,
}) => {
  await app.evaluate(({ shell }) => {
    Reflect.set(globalThis, 'openedLinks', []);
    shell.openExternal = async (target: string) => {
      (Reflect.get(globalThis, 'openedLinks') as string[]).push(target);
    };
  });
  await editorPage.editor.fill('[Example](https://example.com/path)');
  const link = window.getByRole('link', { name: 'Example' });
  await expect(link).toBeVisible();
  const originalUrl = window.url();
  await link.click({ noWaitAfter: true });
  await expect
    .poll(() => app.evaluate(() => Reflect.get(globalThis, 'openedLinks') as string[]))
    .toEqual(['https://example.com/path']);
  expect(window.url()).toBe(originalUrl);
  expect(
    await window.evaluate(() => !!document.querySelector('[aria-label="Markdown editor"]')),
  ).toBe(true);

  await window.evaluate(() => {
    const element = document.querySelector<HTMLAnchorElement>('app-preview a');
    if (!element) throw new Error('Preview link not found');
    element.href = 'http://example.com/other';
    element.target = '_blank';
    element.click();
  });
  await expect
    .poll(() => app.evaluate(() => Reflect.get(globalThis, 'openedLinks') as string[]))
    .toEqual(['https://example.com/path', 'http://example.com/other']);
  expect(await window.evaluate(() => globalThis.open('file:///etc/passwd', '_blank'))).toBeNull();
  expect(await app.evaluate(() => Reflect.get(globalThis, 'openedLinks') as string[])).toEqual([
    'https://example.com/path',
    'http://example.com/other',
  ]);
  expect(app.windows()).toHaveLength(1);
  expect(window.url()).toBe(originalUrl);
});
