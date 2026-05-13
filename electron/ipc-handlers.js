const { ipcMain } = require('electron')
const FileOpener = require('./file-opener')

let mainWindow = null

function setMainWindow(window) {
  mainWindow = window
}

function registerIpcHandlers() {
  ipcMain.handle('media:play', async (event, filePath) => {
    console.log('[IPC] 收到播放请求:', filePath)

    const accessible = await FileOpener.checkPathAccessible(filePath)
    if (!accessible) {
      return {
        success: false,
        error: '无法访问该文件路径，请检查网络连接或权限设置'
      }
    }

    return await FileOpener.openInDefaultPlayer(filePath)
  })

  ipcMain.handle('media:checkPath', async (event, filePath) => {
    return await FileOpener.checkPathAccessible(filePath)
  })

  ipcMain.on('window:minimize', () => {
    if (mainWindow) mainWindow.minimize()
  })

  ipcMain.on('window:maximize', () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize()
      } else {
        mainWindow.maximize()
      }
    }
  })

  ipcMain.on('window:close', () => {
    if (mainWindow) mainWindow.close()
  })

  console.log('[IPC] ✅ 所有处理器已注册')
}

module.exports = { registerIpcHandlers, setMainWindow }
