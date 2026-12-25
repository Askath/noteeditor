// Optional maintainer tool. The studio itself opens directly from disk.
import { chromium } from '@playwright/test';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const base = dirname(fileURLToPath(import.meta.url));
const dest = resolve(base, 'exports');
const load = (name) => readFile(resolve(base, name), 'utf8');
await mkdir(dest, { recursive: true });
let html = await load('index.html');
for (const match of html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g)) {
  const style = await load(match[1]);
  html = html.replace(match[0], () => '<style>' + style + '</style>');
}
for (const match of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  const script = await load(match[1]);
  html = html.replace(match[0], () => '<script>' + script + '</script>');
}
for (const [file, mime] of [
  ['inter.woff2', 'font/woff2'],
  ['jetbrains-mono.woff2', 'font/woff2'],
  ['braies.svg', 'image/svg+xml'],
]) {
  const bytes = await readFile(resolve(base, 'assets', file));
  html = html.replaceAll('assets/' + file, 'data:' + mime + ';base64,' + bytes.toString('base64'));
}
const licenses = await Promise.all(
  ['inter', 'jetbrains-mono', 'lucide'].map((f) => load('assets/' + f + '-LICENSE.txt')),
);
html = html.replace(
  '</body>',
  () =>
    '<template id="licenses">' + licenses.join('\n').replaceAll('<', '&lt;') + '</template></body>',
);
await writeFile(resolve(dest, 'Notebooks.html'), html);
if (process.argv.includes('--html-only')) process.exit(0);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 944 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.setContent(html);
  await page.selectOption('#views', 'custom');
  const custom = '.preview { letter-spacing: 3px; }';
  await page.setInputFiles('#user-file', {
    name: 'user.css',
    mimeType: 'text/css',
    buffer: Buffer.from(custom),
  });
  await page.waitForFunction(
    () => document.querySelector('#user-css').value.includes('3px'),
    null,
    { timeout: 3000 },
  );
  await page.click('[data-action=applyStyle]');
  const spacing = () =>
    page.locator('.preview').evaluate((el) => getComputedStyle(el).letterSpacing);
  assert.equal(await spacing(), '3px');
  await page.click('#theme');
  assert.equal(await spacing(), '3px');
  await page.click('#theme');
  await page.selectOption('#views', 'custom');
  assert.equal(await page.inputValue('#user-css'), custom);
  await page.click('[data-action=disableStyle]');
  assert.notEqual(await spacing(), '3px');
  await page.reload();
  await page.setContent(html);
  for (const [view, name] of [
    ['empty', 'Import Markdown'],
    ['attachments', 'Add attachment'],
  ]) {
    await page.selectOption('#views', view);
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 10000 }),
      page.getByRole('button', { name, exact: true }).click(),
    ]);
    await chooser.setFiles([]);
    assert.equal(await page.inputValue('#views'), view);
  }
  await page.selectOption('#views', 'search');
  await page.fill('#query', '> move');
  await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#views'), 'move');
  await page.click('#edit');
  await page.fill('input[data-key="accent"]', '#ff9988');
  const exported = await page.evaluate(() => css());
  assert.match(exported, /#ff9988/);
  const saved = await page.evaluate(async () => {
    let output;
    window.showSaveFilePicker = async () => ({
      createWritable: async () => ({
        write: async (value) => (output = value),
        close: async () => {},
      }),
    });
    await saveCSS();
    window.showSaveFilePicker = async () => {
      throw new DOMException('Canceled', 'AbortError');
    };
    await saveCSS();
    return output;
  });
  assert.equal(saved, exported);
  await page.click('[data-action=defaults]');
  await page.setInputFiles('#loadcss', {
    name: 'tokens.css',
    mimeType: 'text/css',
    buffer: Buffer.from(exported),
  });
  await page.waitForFunction(() => document.querySelector('#status').textContent.length > 0);
  assert.equal(await page.evaluate(() => css()), exported);
  await page.click('[data-action=defaults]');
  await page.click('#edit');
  await page.evaluate(() => {
    bar.style.display = 'none';
    fit();
  });
  const ids = await page.evaluate(() => screens);
  for (const theme of ['dark', 'light']) {
    const dir = resolve(dest, theme);
    await mkdir(dir, { recursive: true });
    for (const id of ids) {
      const issues = await page.evaluate(
        async ([id, t]) => {
          dark = t === 'dark';
          go(id);
          await document.fonts.ready;
          await Promise.all([...document.images].map((img) => img.decode()));
          const issues = [
            ...app.querySelectorAll(
              'aside, .notes, .popup,.dialog,.reference,.source,.preview,header',
            ),
          ]
            .filter(
              (el) =>
                el.scrollHeight > el.clientHeight + 1 ||
                el.scrollWidth > el.clientWidth + 1 ||
                el.getBoundingClientRect().bottom > 945,
            )
            .map((el) => el.className);
          if (app.innerHTML.includes('undefined')) issues.push('Missing icon or value');
          return issues;
        },
        [id, theme],
      );
      if (issues.length) errors.push([theme, id, issues]);
      await page.screenshot({ path: resolve(dir, id + '.png') });
    }
    console.log(theme, ids.length, 'screens');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
