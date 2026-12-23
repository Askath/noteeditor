// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isMac: process.platform === 'darwin',
  saveNote: (content, title) => ipcRenderer.invoke('save-note', { content, title }),
});
