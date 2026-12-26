const { app, BrowserWindow, screen, shell } = require('electron');
const path = require('node:path');

const { minimum, readBounds, saveBounds } = require('./window-bounds');

function createWindow() {
  const directory = app.getPath('userData');
  const primary = screen.getPrimaryDisplay();
  const displays = [
    primary,
    ...screen.getAllDisplays().filter((display) => display.id !== primary.id),
  ];
  const bounds = readBounds(
    directory,
    displays.map((display) => display.workArea),
  );
  const win = new BrowserWindow({
    name: 'noteedit',
    ...(bounds ?? { width: 1360, height: 860 }),
    ...minimum,
    // Preserve native display modes and migrate existing profiles on their first launch.
    windowStatePersistence: { bounds: !bounds, displayMode: true },
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      enableRemoteModule: false,
    },
  });
  win.on('close', () => saveBounds(directory, win.getNormalBounds()));
  const openExternal = (target) => {
    let parsed;
    try {
      parsed = new URL(target);
    } catch {
      return;
    }
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      void shell.openExternal(parsed.href).catch((error) => {
        console.error('Could not open external link:', error);
      });
    }
  };
  win.webContents.on('will-navigate', (event, target) => {
    event.preventDefault();
    openExternal(target);
  });
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    openExternal(target);
    return { action: 'deny' };
  });
  void win.loadFile(path.join(__dirname, '../../dist/browser/index.html'));
  return win;
}

module.exports = { createWindow };
