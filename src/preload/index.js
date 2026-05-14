const { contextBridge, ipcRenderer } = require('electron')

console.log('[Preload] ========== Preload 脚本加载 ==========')
console.log('[Preload] process.platform:', process.platform)

contextBridge.exposeInMainWorld('electronAPI', {
  playMedia: (filePath) => ipcRenderer.invoke('media:play', filePath),
  checkPathAccess: (filePath) => ipcRenderer.invoke('media:checkPath', filePath),
  platform: process.platform,
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close')
})

console.log('[Preload] ✅ contextBridge 暴露完成')
console.log('[Preload] electronAPI 方法:', Object.keys({
  playMedia: 'fn',
  checkPathAccess: 'fn',
  platform: process.platform,
  minimizeWindow: 'fn',
  maximizeWindow: 'fn',
  closeWindow: 'fn'
}))
console.log('[Preload] ========== Preload 脚本加载完成 ==========')
