const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  playMedia: (filePath) => ipcRenderer.invoke('media:play', filePath),
  checkPathAccess: (filePath) => ipcRenderer.invoke('media:checkPath', filePath),
  platform: process.platform,
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close')
})
