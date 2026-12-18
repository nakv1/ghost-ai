const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mirrorAPI', {
  closeSelf: () => ipcRenderer.invoke('mirror:close-self'),
  getPrimarySourceId: () => ipcRenderer.invoke('mirror:primary-source-id')
});
