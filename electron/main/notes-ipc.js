const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const { openLibrary, isMarkdown, readMarkdown } = require('../storage/notes.cjs');
const { peekImport, takeImport } = require('./markdown-import');

let library;
let libraryDirectory;

function getLibrary() {
  const directory = app.getPath('userData');
  if (directory !== libraryDirectory) {
    library?.close();
    library = undefined;
    libraryDirectory = undefined;
    library = openLibrary(directory);
    libraryDirectory = directory;
  }
  return library;
}

function closeLibrary() {
  library?.close();
}

function handle(channel, operation) {
  ipcMain.handle(channel, (event, ...args) => {
    if (
      !BrowserWindow.fromWebContents(event.sender) ||
      event.senderFrame !== event.sender.mainFrame
    ) {
      throw new Error('Window not found');
    }
    return operation(...args);
  });
}

function registerNoteHandlers() {
  handle('get-projects', () => getLibrary().getProjects());
  handle('list-notes', (projectId) => getLibrary().listNotes(projectId));
  handle('read-note', (projectId, id) => getLibrary().readNote(projectId, id));
  handle('save-note', (request) => getLibrary().saveNote(request));
  handle('peek-import', peekImport);
  handle('finish-import', (projectId) => {
    const filename = takeImport();
    if (projectId === undefined) return null;
    if (!filename || !isMarkdown(filename)) throw new Error('Select a Markdown file');
    return getLibrary().importNote(projectId, path.parse(filename).name, readMarkdown(filename));
  });
}

module.exports = { registerNoteHandlers, closeLibrary };
