const { BrowserWindow, shell } = require('electron');
const path = require('node:path');

function createWindow() {
  const win = new BrowserWindow({
    name: 'noteedit',
    width: 1360,
    height: 860,
    minWidth: 800,
    minHeight: 600,
    windowStatePersistence: true,
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      enableRemoteModule: false,
    },
  });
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
