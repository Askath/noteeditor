import { _electron as electron } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { readFile, realpath } from 'node:fs/promises';
import { EditorPage } from '../../pages/editor-page';
import { expect, test } from '../../fixtures';

test('restores window size after restarting', async ({ dataDir }) => {
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined;
  try {
    const launch = () =>
      electron.launch({
        executablePath: process.platform === 'darwin' ? './scripts/electron.sh' : undefined,
        args: ['.', `--user-data-dir=${dataDir}`],
      });
    app = await launch();
    const window = await app.firstWindow();
    await expect(new EditorPage(window).editor).toBeVisible();
    expect(await app.evaluate(({ app }) => app.getName())).toBe('Feder');
    await expect(window).toHaveTitle('Feder');
    if (process.platform === 'darwin') {
      const name = execFileSync('osascript', [
        '-l',
        'JavaScript',
        '-e',
        `ObjC.import('AppKit'); $.NSRunningApplication.runningApplicationWithProcessIdentifier(${String(app.process().pid)}).localizedName.js`,
      ]);
      expect(name.toString().trim()).toBe('Feder');
      expect(await app.evaluate(({ Menu }) => Menu.getApplicationMenu()?.items[0].label)).toBe(
        'Feder',
      );
      expect(await app.evaluate(({ app }) => app.isPackaged)).toBe(false);
    }
    expect(await realpath(await app.evaluate(({ app }) => app.getPath('userData')))).toBe(
      await realpath(dataDir),
    );
    expect(
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize()),
    ).toEqual([1360, 860]);
    expect(
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getMinimumSize()),
    ).toEqual([800, 600]);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(900, 650));
    await expect
      .poll(() => app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize()))
      .toEqual([900, 650]);
    // Wait for the renderer to receive the resize before closing the window.
    await expect.poll(() => window.evaluate(() => innerWidth)).toBe(900);
    await app.close();
    app = undefined;
    const snapshot = await readFile(join(dataDir, 'window-bounds.json'), 'utf8');
    expect(JSON.parse(snapshot)).toMatchObject({ width: 900, height: 650 });
    const reopened = await launch();
    app = reopened;
    await expect(new EditorPage(await reopened.firstWindow()).editor).toBeVisible();
    await expect
      .poll(() =>
        reopened.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize()),
      )
      .toEqual([900, 650]);
  } finally {
    await app?.close();
  }
});
