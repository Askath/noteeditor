// main.js
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const fs = require('node:fs/promises');
const url = require('url');
const path = require('path');

// Error Handling
process.on('uncaughtException', (error) => {
  console.error('Unexpected error: ', error);
});
function createWindow() {
  const win = new BrowserWindow({
    name: 'noteedit',
    width: 800,
    height: 600,
    minWidth: 800,
    minHeight: 600,
    windowStatePersistence: true,
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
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
  win.loadURL(
    url.format({
      pathname: path.join(__dirname, 'dist/browser/index.html'),
      protocol: 'file:',
      slashes: true,
    }),
  );
}
// App Lifecycle
app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

const notePaths = new Map();
ipcMain.handle('new-note', (event) => {
  if (!BrowserWindow.fromWebContents(event.sender)) throw new Error('Window not found');
  notePaths.delete(event.sender.id);
});
ipcMain.handle('save-note', async (event, { content, title }) => {
  if (typeof content !== 'string' || (title !== undefined && typeof title !== 'string')) {
    throw new Error('Invalid save request');
  }
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window) throw new Error('Window not found');
  let filePath = notePaths.get(event.sender.id);
  if (!filePath) {
    if (!title || !title.trim()) throw new Error('A title is required');
    const name = title.trim().replace(/[/\\:\x00-\x1f]/g, '-');
    const directory = path.join(app.getPath('userData'), 'notes');
    await fs.mkdir(directory, { recursive: true });
    for (let suffix = 0; ; suffix++) {
      filePath = path.join(directory, `${name}${suffix ? ` ${suffix}` : ''}.md`);
      try {
        await fs.writeFile(filePath, content, { encoding: 'utf8', flag: 'wx' });
        break;
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
    }
  } else {
    await fs.writeFile(filePath, content, 'utf8');
  }
  if (!notePaths.has(event.sender.id)) {
    notePaths.set(event.sender.id, filePath);
    event.sender.once('destroyed', () => notePaths.delete(event.sender.id));
  }
  return true;
});
