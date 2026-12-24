const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isMac: process.platform === 'darwin',
  getProjects: () => ipcRenderer.invoke('get-projects'),
  listNotes: (projectId) => ipcRenderer.invoke('list-notes', projectId),
  readNote: (projectId, id) => ipcRenderer.invoke('read-note', projectId, id),
  saveNote: (request) => ipcRenderer.invoke('save-note', request),
  peekImport: () => ipcRenderer.invoke('peek-import'),
  finishImport: (projectId) => ipcRenderer.invoke('finish-import', projectId),
  onImportAvailable: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('import-available', listener);
    return () => {
      ipcRenderer.removeListener('import-available', listener);
    };
  },
});
