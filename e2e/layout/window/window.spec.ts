import { _electron as electron } from '@playwright/test';
import { realpath } from 'node:fs/promises';
import { EditorPage } from '../../pages/editor-page';
import { expect, test } from '../../fixtures';

test('restores window size after restarting', async ({ dataDir }) => {
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined;
  try {
    const launch = () => electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
    app = await launch();
    const window = await app.firstWindow();
    await expect(new EditorPage(window).editor).toBeVisible();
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
    const reopened = await launch();
    app = reopened;
    await expect(new EditorPage(await reopened.firstWindow()).editor).toBeVisible();
    // The first window can appear before Electron restores its saved bounds.
    await expect
      .poll(() =>
        reopened.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getSize()),
      )
      .toEqual([900, 650]);
  } finally {
    await app?.close();
  }
});
