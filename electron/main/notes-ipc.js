const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('node:path');
const { openLibrary, isMarkdown, readMarkdown } = require('../storage/notes.cjs');
const { peekImport, takeImport } = require('./markdown-import');

const pendingProjectMenus = new WeakMap();
let library;
let libraryDirectory;

function getLibrary() {
  const directory = app.getPath('userData');
  if (directory !== libraryDirectory) {
    library?.close();
    library = undefined;
    libraryDirectory = undefined;
    library = openLibrary(directory, { backgroundSearch: true });
    libraryDirectory = directory;
  }
  return library;
}

function closeLibrary() {
  library?.close();
}

function resetLibrary() {
  getLibrary().resetLibrary();
}

function senderWindow(event) {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window || event.senderFrame !== event.sender.mainFrame) {
    throw new Error('Window not found');
  }
  return window;
}

function handle(channel, operation) {
  ipcMain.handle(channel, (event, ...args) => {
    senderWindow(event);
    return operation(...args);
  });
}

function setMoveNoteEnabled(enabled) {
  if (typeof enabled !== 'boolean') throw new Error('Invalid menu state');
  const item = Menu.getApplicationMenu()?.getMenuItemById('move-note');
  if (item) item.enabled = enabled;
}

function queueProjectMenu(window, command) {
  pendingProjectMenus.set(window, command);
  window.webContents.send('project-menu-available');
}

function registerNoteHandlers() {
  ipcMain.handle('take-project-menu', (event) => {
    const window = senderWindow(event);
    const command = pendingProjectMenus.get(window);
    pendingProjectMenus.delete(window);
    return command ?? null;
  });
  handle('set-move-note-enabled', setMoveNoteEnabled);
  ipcMain.handle('show-note-context-menu', (event, noteId) => {
    const window = senderWindow(event);
    if (typeof noteId !== 'string' || !noteId) throw new Error('Invalid note ID');
    const menu = Menu.buildFromTemplate([
      {
        id: 'context-move-note',
        label: 'Move Note…',
        click: () => {
          if (!window.isDestroyed()) window.webContents.send('move-note-requested', noteId);
        },
      },
    ]);
    menu.popup({ window });
  });

  handle('create-project', (name) => getLibrary().createProject(name));
  handle('open-project', (projectId) => getLibrary().openProject(projectId));
  handle('get-editor-preferences', () => getLibrary().getEditorPreferences());
  handle('save-editor-preferences', (preferences) =>
    getLibrary().saveEditorPreferences(preferences),
  );
  handle('get-projects', () => getLibrary().getProjects());
  handle('get-explorer', (projectId) => getLibrary().getExplorer(projectId));
  handle('search-note-bodies', (request) => getLibrary().searchNoteBodies(request));
  handle('create-folder', (projectId, name, parentId) =>
    getLibrary().createFolder(projectId, name, parentId),
  );
  handle('move-note', (projectId, noteId, folderId) =>
    getLibrary().moveNote(projectId, noteId, folderId),
  );
  handle('set-explorer-sort', (projectId, sort) => getLibrary().setExplorerSort(projectId, sort));
  handle('open-note', (projectId, id) => getLibrary().openNote(projectId, id));
  handle('save-note', (request) => getLibrary().saveNote(request));
  handle('peek-import', peekImport);
  handle('finish-import', (projectId) => {
    const filename = takeImport();
    if (projectId === undefined) return null;
    if (!filename || !isMarkdown(filename)) throw new Error('Select a Markdown file');
    return getLibrary().importNote(projectId, path.parse(filename).name, readMarkdown(filename));
  });
}

module.exports = {
  registerNoteHandlers,
  closeLibrary,
  resetLibrary,
  setMoveNoteEnabled,
  queueProjectMenu,
};
