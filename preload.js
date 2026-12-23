// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveNote: (content, title) => ipcRenderer.invoke('save-note', { content, title }),
});
