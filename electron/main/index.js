const { app, BrowserWindow, Menu } = require('electron');
const { enqueueImport, pickMarkdown } = require('./markdown-import');
const { registerNoteHandlers, closeLibrary } = require('./notes-ipc');
const { createWindow } = require('./window');

process.on('uncaughtException', (error) => {
  console.error('Unexpected error: ', error);
});

registerNoteHandlers();

app.on('open-file', (event, filename) => {
  event.preventDefault();
  enqueueImport(filename);
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
      {
        label: 'File',
        submenu: [
          {
            id: 'import-markdown',
            label: 'Import Markdown…',
            click: () => {
              void pickMarkdown();
            },
          },
          { type: 'separator' },
          { role: 'close' },
        ],
      },
      { role: 'editMenu' },
      { role: 'viewMenu' },
      { role: 'windowMenu' },
    ]),
  );
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
app.on('will-quit', closeLibrary);
