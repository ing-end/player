import { app, BrowserWindow, nativeImage } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import { registerIpcHandlers, setMainWindow } from './ipc-handlers.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

console.log('[Main] ========== 主进程启动 ==========')
console.log('[Main] __dirname:', __dirname)
console.log('[Main] __filename:', __filename)
console.log('[Main] process.platform:', process.platform)
console.log('[Main] ELECTRON_RENDERER_URL:', process.env.ELECTRON_RENDERER_URL || '未设置 (生产模式)')

let mainWindow = null

function createWindow() {
  console.log('[Main] --- 创建窗口 ---')
  
  const preloadPath = path.join(__dirname, '../preload/index.js')
  const rendererPath = path.join(__dirname, '../renderer/index.html')
  
  console.log('[Main] preload 路径:', preloadPath)
  console.log('[Main] preload 存在:', fs.existsSync(preloadPath))
  console.log('[Main] renderer 路径:', rendererPath)
  console.log('[Main] renderer 存在:', fs.existsSync(rendererPath))
  
  const windowOptions = {
    width: 1280,
    height: 800,
    minWidth: 1280,
    minHeight: 720,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#141414',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: preloadPath,
      backgroundThrottling: false,
      spellcheck: false,
      devTools: true
    }
  }

  const iconPath = path.join(__dirname, '../../build/icon.ico')
  console.log('[Main] icon 路径:', iconPath)
  console.log('[Main] icon 存在:', fs.existsSync(iconPath))
  
  if (fs.existsSync(iconPath)) {
    windowOptions.icon = nativeImage.createFromPath(iconPath)
    console.log('[Main] ✅ 图标已加载')
  } else {
    console.log('[Main] ⚠️ 图标不存在，使用默认')
  }

  mainWindow = new BrowserWindow(windowOptions)
  console.log('[Main] 窗口已创建')

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('[Main] ❌ 页面加载失败:', errorCode, errorDescription)
  })

  mainWindow.webContents.on('dom-ready', () => {
    console.log('[Main] ✅ DOM 已就绪')
  })

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Main] ✅ 页面加载完成')
  })

  setMainWindow(mainWindow)

  if (process.env.ELECTRON_RENDERER_URL) {
    console.log('[Main] 加载开发服务器 URL:', process.env.ELECTRON_RENDERER_URL)
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    console.log('[Main] 加载本地文件:', path.join(__dirname, '../renderer/index.html'))
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    console.log('[Main] 窗口已关闭')
    mainWindow = null
  })
  
  console.log('[Main] --- 窗口创建完成 ---')
}

app.whenReady().then(() => {
  console.log('[Main] ========== app.whenReady() 触发 ==========')
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  console.log('[Main] 所有窗口已关闭')
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('uncaughtException', (error) => {
  console.error('[Main] ❌ 未捕获异常:', error)
})
