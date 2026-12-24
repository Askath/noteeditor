const { app, BrowserWindow, dialog } = require('electron');
const path = require('node:path');
const { createWindow } = require('./window');

const imports = [];
let pickingFile = false;

function enqueueImport(filename) {
  imports.push(filename);
  if (!app.isReady()) return;
  const window = BrowserWindow.getAllWindows()[0] ?? createWindow();
  if (window.isMinimized()) window.restore();
  window.focus();
  window.webContents.send('import-available');
}

async function pickMarkdown() {
  if (pickingFile) return;
  pickingFile = true;
  try {
    const window =
      BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? createWindow();
    const result = await dialog.showOpenDialog(window, {
      title: 'Import Markdown',
      properties: ['openFile'],
      filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }],
    });
    if (!result.canceled && result.filePaths[0]) enqueueImport(result.filePaths[0]);
  } catch {
    dialog.showErrorBox('Import Markdown', 'Could not open the file picker.');
  } finally {
    pickingFile = false;
  }
}

function peekImport() {
  return imports.length ? path.basename(imports[0]) : null;
}

function takeImport() {
  return imports.shift();
}

module.exports = { enqueueImport, pickMarkdown, peekImport, takeImport };
