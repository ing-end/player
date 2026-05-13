# 自定义无边框窗口标题栏实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将应用改为无边框窗口，并添加自定义标题栏以匹配应用的暗红/橙配色主题

**Architecture:** 使用 Electron 的 `frame: false` 配置移除原生窗口边框，创建自定义 Vue 组件作为标题栏，通过 IPC 通信控制窗口操作（最小化、最大化、关闭）

**Tech Stack:** Electron, Vue 3, IPC communication, CSS

---

### Task 1: 修改 Electron 主进程配置

**Files:**
- Modify: `d:\DevelopProject\player\electron\main.js:7-23`

- [ ] **Step 1: 修改 BrowserWindow 配置**

```javascript
function createWindow() {
  mainWindow = new BrowserWindow({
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
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
      spellcheck: false
    }
  })
```

- [ ] **Step 2: 重启应用验证窗口无边框**

```bash
npm run dev
```

Expected: 应用窗口无边框显示，但仍有可调整大小的边框

### Task 2: 添加窗口控制 IPC 处理

**Files:**
- Modify: `d:\DevelopProject\player\electron\ipc-handlers.js`

- [ ] **Step 1: 添加窗口控制 IPC 处理**

```javascript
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

  // 窗口控制 IPC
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
```

- [ ] **Step 2: 在 main.js 中注册主窗口实例**

```javascript
const { app, BrowserWindow } = require('electron')
const path = require('path')
const { registerIpcHandlers, setMainWindow } = require('./ipc-handlers')

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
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
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
      spellcheck: false
    }
  })

  setMainWindow(mainWindow)

  mainWindow.loadURL('http://localhost:5173')

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
```

### Task 3: 暴露窗口控制 API

**Files:**
- Modify: `d:\DevelopProject\player\electron\preload.js`

- [ ] **Step 1: 添加窗口控制方法到 preload.js**

```javascript
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  playMedia: (filePath) => ipcRenderer.invoke('media:play', filePath),
  checkPathAccess: (filePath) => ipcRenderer.invoke('media:checkPath', filePath),
  platform: process.platform,
  // 窗口控制
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close')
})
```

### Task 4: 创建 TitleBar 组件

**Files:**
- Create: `d:\DevelopProject\player\src\components\TitleBar.vue`

- [ ] **Step 1: 创建 TitleBar 组件**

```vue
<template>
  <div class="titlebar">
    <div class="titlebar-drag-region">
      <div class="titlebar-left">
        <svg class="app-icon" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
        <span class="app-title">JPlayer</span>
      </div>

      <div class="titlebar-right">
        <div class="window-controls">
          <button class="control-btn" @click="handleMinimize" title="最小化">
            <svg viewBox="0 0 12 12" width="12" height="12">
              <line x1="0" y1="6" x2="12" y2="6" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </button>
          <button class="control-btn" @click="handleMaximize" :title="isMaximized ? '还原' : '最大化'">
            <svg viewBox="0 0 12 12" width="12" height="12">
              <rect x="1" y="1" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </button>
          <button class="control-btn close-btn" @click="handleClose" title="关闭">
            <svg viewBox="0 0 12 12" width="12" height="12">
              <line x1="1" y1="1" x2="11" y2="11" stroke="currentColor" stroke-width="1.5"/>
              <line x1="11" y1="1" x2="1" y2="11" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const isMaximized = ref(false)

function handleMinimize() {
  window.electronAPI.minimizeWindow()
}

function handleMaximize() {
  window.electronAPI.maximizeWindow()
}

function handleClose() {
  window.electronAPI.closeWindow()
}

function handleDoubleClick(e) {
  if (e.target.closest('.window-controls')) return
  handleMaximize()
}

onMounted(() => {
  document.addEventListener('dblclick', handleDoubleClick)
})

onUnmounted(() => {
  document.removeEventListener('dblclick', handleDoubleClick)
})
</script>

<style scoped>
.titlebar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 36px;
  background: rgba(20, 20, 20, 0.95);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  z-index: 9999;
  user-select: none;
}

.titlebar-drag-region {
  -webkit-app-region: drag;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
}

.titlebar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.app-icon {
  width: 16px;
  height: 16px;
  color: var(--color-primary);
}

.app-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  letter-spacing: 0.5px;
}

.titlebar-right {
  display: flex;
  align-items: center;
}

.window-controls {
  display: flex;
  -webkit-app-region: no-drag;
}

.control-btn {
  width: 46px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
}

.control-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.close-btn:hover {
  background: var(--color-primary);
  color: #fff;
}

.control-btn svg {
  width: 12px;
  height: 12px;
}
</style>
```

### Task 5: 集成 TitleBar 到应用

**Files:**
- Modify: `d:\DevelopProject\player\src\App.vue`

- [ ] **Step 1: 添加 TitleBar 组件到 App.vue**

```vue
<template>
  <div class="app-container">
    <TitleBar />
    <Sidebar v-if="isAuthenticated" />
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth-store'
import Sidebar from '@/components/Sidebar.vue'
import TitleBar from '@/components/TitleBar.vue'

const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isLoggedIn)
</script>

<style scoped>
.app-container {
  display: flex;
  height: 100vh;
  background: var(--bg-primary);
}

.main-content {
  flex: 1;
  overflow-y: auto;
}
</style>
```

### Task 6: 调整全局样式

**Files:**
- Modify: `d:\DevelopProject\player\src\styles\global.css:15-22`

- [ ] **Step 1: 添加 body padding-top 补偿标题栏高度**

```css
body {
  font-family: var(--font-family);
  font-size: var(--font-size-body);
  line-height: var(--line-height-normal);
  color: var(--text-primary);
  background-color: var(--bg-primary);
  overflow-x: hidden;
  padding-top: 36px;
}
```

- [ ] **Step 2: 重启应用验证整体效果**

```bash
npm run dev
```

Expected: 应用显示自定义标题栏，窗口可拖拽移动，按钮工作正常

### Task 7: 测试验证

- [ ] **Step 1: 测试标题栏拖拽**

- 在标题栏空白区域按下鼠标拖拽
- Expected: 窗口可以移动位置

- [ ] **Step 2: 测试窗口控制按钮**

- 点击最小化按钮
- Expected: 窗口最小化到任务栏

- 点击最大化/还原按钮
- Expected: 窗口在最大化和正常大小之间切换

- 点击关闭按钮
- Expected: 应用退出

- [ ] **Step 3: 测试双击标题栏**

- 双击标题栏非按钮区域
- Expected: 窗口在最大化和正常大小之间切换

- [ ] **Step 4: 测试应用功能**

- 确认登录、浏览媒体库、播放功能正常工作
- 确认侧边栏和主内容区布局正常
- Expected: 所有功能不受影响
