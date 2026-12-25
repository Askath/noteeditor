import { _electron as electron } from '@playwright/test';
import { realpath } from 'node:fs/promises';
import { expect, test } from '../../fixtures';

test('restores window size after restarting', async ({ dataDir }) => {
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined;
  try {
    const launch = () => electron.launch({ args: ['.', `--user-data-dir=${dataDir}`] });
    app = await launch();
    await app.firstWindow();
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
    await app.close();
    app = undefined;
    const reopened = await launch();
    app = reopened;
    await reopened.firstWindow();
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
