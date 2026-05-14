# electron-vite 迁移实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 Jellyfin 桌面播放器项目迁移到 electron-vite 构建工具，采用约定式目录结构

**Architecture:** 重新组织项目目录为 src/main/（主进程）、src/preload/（预加载）、src/renderer/（渲染进程），创建 electron.vite.config.js 统一构建配置

**Tech Stack:** electron-vite, Vite 5, Vue 3, Electron 31, electron-builder

---

### Task 1: 安装 electron-vite 并更新 package.json

**Files:**
- Modify: `d:\DevelopProject\player\package.json`

- [ ] **Step 1: 安装 electron-vite 依赖**

```bash
cd d:\DevelopProject\player
npm install electron-vite -D
```

- [ ] **Step 2: 移除不再需要的依赖**

```bash
npm uninstall concurrently wait-on
```

- [ ] **Step 3: 更新 package.json scripts**

修改 `d:\DevelopProject\player\package.json` 中的 scripts 字段：

```json
{
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "preview": "electron-vite preview",
    "electron:build": "electron-vite build && electron-builder"
  }
}
```

- [ ] **Step 4: 更新 package.json main 入口**

将 `"main": "electron/main.js"` 改为：

```json
{
  "main": "./out/main/index.js"
}
```

- [ ] **Step 5: 提交**

```bash
git add package.json
git commit -m "chore: install electron-vite and update package.json scripts"
```

---

### Task 2: 创建 electron.vite.config.js 配置文件

**Files:**
- Create: `d:\DevelopProject\player\electron.vite.config.js`

- [ ] **Step 1: 创建配置文件**

创建 `d:\DevelopProject\player\electron.vite.config.js`：

```javascript
import { defineConfig } from 'electron-vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        external: ['electron']
      }
    }
  },
  preload: {
    build: {
      rollupOptions: {
        external: ['electron']
      }
    }
  },
  renderer: {
    plugins: [vue()],
    resolve: {
      alias: {
        '@renderer': path.resolve(__dirname, 'src/renderer')
      }
    },
    server: {
      port: 5173,
      strictPort: true
    }
  }
})
```

- [ ] **Step 2: 提交**

```bash
git add electron.vite.config.js
git commit -m "feat: add electron-vite configuration"
```

---

### Task 3: 重组目录结构

**Files:**
- Create: `d:\DevelopProject\player\src\main\` (目录)
- Create: `d:\DevelopProject\player\src\preload\` (目录)
- Create: `d:\DevelopProject\player\src\renderer\` (目录)

- [ ] **Step 1: 创建新的目录结构**

```bash
cd d:\DevelopProject\player
mkdir src\main
mkdir src\preload
mkdir src\renderer
```

- [ ] **Step 2: 移动 Electron 主进程文件**

```bash
# 移动主进程文件
move electron\main.js src\main\index.js
move electron\ipc-handlers.js src\main\ipc-handlers.js
move electron\file-opener.js src\main\file-opener.js
```

- [ ] **Step 3: 移动预加载脚本**

```bash
move electron\preload.js src\preload\index.js
```

- [ ] **Step 4: 移动渲染进程文件**

```bash
# 移动所有渲染进程文件到 src/renderer/
move src\main.js src\renderer\main.js
move src\App.vue src\renderer\App.vue
move src\router src\renderer\router
move src\components src\renderer\components
move src\views src\renderer\views
move src\stores src\renderer\stores
move src\services src\renderer\services
move src\utils src\renderer\utils
move src\styles src\renderer\styles
```

- [ ] **Step 5: 删除空的 electron 目录**

```bash
rmdir electron
```

- [ ] **Step 6: 提交**

```bash
git add -A
git commit -m "refactor: restructure directory for electron-vite convention"
```

---

### Task 4: 更新主进程代码（src/main/index.js）

**Files:**
- Modify: `d:\DevelopProject\player\src\main\index.js`

- [ ] **Step 1: 读取当前 main.js 内容**

当前内容：

```javascript
const { app, BrowserWindow, nativeImage } = require('electron')
const path = require('path')
const { registerIpcHandlers, setMainWindow } = require('./ipc-handlers')

let mainWindow = null

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'public', 'icon.png')
  const icon = nativeImage.createFromPath(iconPath)

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1280,
    minHeight: 720,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#141414',
    icon: icon,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
      spellcheck: false
    }
  })

  setMainWindow(mainWindow)

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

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

- [ ] **Step 2: 写入更新后的代码**

覆盖 `d:\DevelopProject\player\src\main\index.js`：

```javascript
const { app, BrowserWindow, nativeImage } = require('electron')
const path = require('path')
const { registerIpcHandlers, setMainWindow } = require('./ipc-handlers')

let mainWindow = null

function createWindow() {
  const iconPath = path.join(__dirname, '../../public/icon.png')
  const icon = nativeImage.createFromPath(iconPath)

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1280,
    minHeight: 720,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#141414',
    icon: icon,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/index.js'),
      backgroundThrottling: false,
      spellcheck: false
    }
  })

  setMainWindow(mainWindow)

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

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

关键变更：
- `path.join(__dirname, '..', 'public', 'icon.png')` → `path.join(__dirname, '../../public/icon.png')`
- `path.join(__dirname, 'preload.js')` → `path.join(__dirname, '../preload/index.js')`
- 删除 `isDev` 判断逻辑
- 改为使用 `process.env.ELECTRON_RENDERER_URL` 环境变量
- 开发环境：加载 Vite 开发服务器 URL
- 生产环境：加载 `../renderer/index.html`

- [ ] **Step 3: 提交**

```bash
git add src/main/index.js
git commit -m "refactor: update main process for electron-vite directory structure"
```

---

### Task 5: 更新预加载脚本路径引用

**Files:**
- Modify: `d:\DevelopProject\player\src\main\ipc-handlers.js`

- [ ] **Step 1: 无需修改 ipc-handlers.js**

ipc-handlers.js 使用 `require('./file-opener')` 相对路径，因为 file-opener.js 已移动到同一目录（src/main/），无需更改。

- [ ] **Step 2: 确认 preload 脚本无需修改**

src/preload/index.js 内容：

```javascript
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  playMedia: (filePath) => ipcRenderer.invoke('media:play', filePath),
  checkPathAccess: (filePath) => ipcRenderer.invoke('media:checkPath', filePath),
  platform: process.platform,
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close')
})
```

无需修改。

- [ ] **Step 3: 提交（如有任何微小调整）**

```bash
git add src/main/ipc-handlers.js src/preload/index.js
git commit -m "chore: verify electron preload scripts paths"
```

---

### Task 6: 更新 index.html 入口路径

**Files:**
- Modify: `d:\DevelopProject\player\index.html`

- [ ] **Step 1: 更新 script 标签路径**

读取当前 index.html：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: http: https:; connect-src *;">
  <title>JPlayer - Jellyfin Desktop Player</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

覆盖 `d:\DevelopProject\player\index.html`：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: http: https:; connect-src *;">
  <title>JPlayer - Jellyfin Desktop Player</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/renderer/main.js"></script>
</body>
</html>
```

关键变更：
- `/src/main.js` → `/src/renderer/main.js`

- [ ] **Step 2: 提交**

```bash
git add index.html
git commit -m "refactor: update index.html entry point for electron-vite"
```

---

### Task 7: 批量更新渲染进程中的别名引用

**Files:**
- Modify: 所有使用 `@/` 别名的 Vue 组件和 JS 文件（共 17 个文件）

需要替换的文件列表：

1. `d:\DevelopProject\player\src\renderer\views\LoginView.vue:84`
2. `d:\DevelopProject\player\src\renderer\views\LibraryView.vue:51-52`
3. `d:\DevelopProject\player\src\renderer\views\HomeView.vue:53-55`
4. `d:\DevelopProject\player\src\renderer\views\DetailView.vue:105-108`
5. `d:\DevelopProject\player\src\renderer\stores\media-store.js:2`
6. `d:\DevelopProject\player\src\renderer\stores\auth-store.js:2-4`
7. `d:\DevelopProject\player\src\renderer\router\index.js:2`
8. `d:\DevelopProject\player\src\renderer\components\Sidebar.vue:42-43`
9. `d:\DevelopProject\player\src\renderer\components\PlayButton.vue:19`
10. `d:\DevelopProject\player\src\renderer\components\MediaCard.vue:55-56`
11. `d:\DevelopProject\player\src\renderer\components\HeroBanner.vue:45`
12. `d:\DevelopProject\player\src\renderer\components\ContentRow.vue:35`
13. `d:\DevelopProject\player\src\renderer\App.vue:18-20`

- [ ] **Step 1: 更新 LoginView.vue**

读取 `d:\DevelopProject\player\src\renderer\views\LoginView.vue` 第 84 行，将：

```javascript
import { useAuthStore } from '@/stores/auth-store'
```

替换为：

```javascript
import { useAuthStore } from '@renderer/stores/auth-store'
```

- [ ] **Step 2: 更新 LibraryView.vue**

读取 `d:\DevelopProject\player\src\renderer\views\LibraryView.vue` 第 51-52 行，将：

```javascript
import { useMediaStore } from '@/stores/media-store'
import MediaCard from '@/components/MediaCard.vue'
```

替换为：

```javascript
import { useMediaStore } from '@renderer/stores/media-store'
import MediaCard from '@renderer/components/MediaCard.vue'
```

- [ ] **Step 3: 更新 HomeView.vue**

读取 `d:\DevelopProject\player\src\renderer\views\HomeView.vue` 第 53-55 行，将：

```javascript
import { useMediaStore } from '@/stores/media-store'
import HeroBanner from '@/components/HeroBanner.vue'
import ContentRow from '@/components/ContentRow.vue'
```

替换为：

```javascript
import { useMediaStore } from '@renderer/stores/media-store'
import HeroBanner from '@renderer/components/HeroBanner.vue'
import ContentRow from '@renderer/components/ContentRow.vue'
```

- [ ] **Step 4: 更新 DetailView.vue**

读取 `d:\DevelopProject\player\src\renderer\views\DetailView.vue` 第 105-108 行，将：

```javascript
import { useMediaStore } from '@/stores/media-store'
import PlayButton from '@/components/PlayButton.vue'
import jellyfinApi from '@/services/jellyfin-api'
import { formatDate, formatDuration, formatRating } from '@/utils/formatters'
```

替换为：

```javascript
import { useMediaStore } from '@renderer/stores/media-store'
import PlayButton from '@renderer/components/PlayButton.vue'
import jellyfinApi from '@renderer/services/jellyfin-api'
import { formatDate, formatDuration, formatRating } from '@renderer/utils/formatters'
```

- [ ] **Step 5: 更新 media-store.js**

读取 `d:\DevelopProject\player\src\renderer\stores\media-store.js` 第 2 行，将：

```javascript
import jellyfinApi from '@/services/jellyfin-api'
```

替换为：

```javascript
import jellyfinApi from '@renderer/services/jellyfin-api'
```

- [ ] **Step 6: 更新 auth-store.js**

读取 `d:\DevelopProject\player\src\renderer\stores\auth-store.js` 第 2-4 行，将：

```javascript
import authService from '@/services/auth-service'
import jellyfinApi from '@/services/jellyfin-api'
import { useMediaStore } from '@/stores/media-store'
```

替换为：

```javascript
import authService from '@renderer/services/auth-service'
import jellyfinApi from '@renderer/services/jellyfin-api'
import { useMediaStore } from '@renderer/stores/media-store'
```

- [ ] **Step 7: 更新 router/index.js**

读取 `d:\DevelopProject\player\src\renderer\router\index.js` 第 2 行，将：

```javascript
import { useAuthStore } from '@/stores/auth-store'
```

替换为：

```javascript
import { useAuthStore } from '@renderer/stores/auth-store'
```

- [ ] **Step 8: 更新 Sidebar.vue**

读取 `d:\DevelopProject\player\src\renderer\components\Sidebar.vue` 第 42-43 行，将：

```javascript
import { useAuthStore } from '@/stores/auth-store'
import { useMediaStore } from '@/stores/media-store'
```

替换为：

```javascript
import { useAuthStore } from '@renderer/stores/auth-store'
import { useMediaStore } from '@renderer/stores/media-store'
```

- [ ] **Step 9: 更新 PlayButton.vue**

读取 `d:\DevelopProject\player\src\renderer\components\PlayButton.vue` 第 19 行，将：

```javascript
import { useMediaStore } from '@/stores/media-store'
```

替换为：

```javascript
import { useMediaStore } from '@renderer/stores/media-store'
```

- [ ] **Step 10: 更新 MediaCard.vue**

读取 `d:\DevelopProject\player\src\renderer\components\MediaCard.vue` 第 55-56 行，将：

```javascript
import jellyfinApi from '@/services/jellyfin-api'
import { formatDate } from '@/utils/formatters'
```

替换为：

```javascript
import jellyfinApi from '@renderer/services/jellyfin-api'
import { formatDate } from '@renderer/utils/formatters'
```

- [ ] **Step 11: 更新 HeroBanner.vue**

读取 `d:\DevelopProject\player\src\renderer\components\HeroBanner.vue` 第 45 行，将：

```javascript
import { formatDate, formatDuration } from '@/utils/formatters'
```

替换为：

```javascript
import { formatDate, formatDuration } from '@renderer/utils/formatters'
```

- [ ] **Step 12: 更新 ContentRow.vue**

读取 `d:\DevelopProject\player\src\renderer\components\ContentRow.vue` 第 35 行，将：

```javascript
import { useMediaStore } from '@/stores/media-store'
```

替换为：

```javascript
import { useMediaStore } from '@renderer/stores/media-store'
```

- [ ] **Step 13: 更新 App.vue**

读取 `d:\DevelopProject\player\src\renderer\App.vue` 第 18-20 行，将：

```javascript
import { useAuthStore } from '@/stores/auth-store'
import Sidebar from '@/components/Sidebar.vue'
import TitleBar from '@/components/TitleBar.vue'
```

替换为：

```javascript
import { useAuthStore } from '@renderer/stores/auth-store'
import Sidebar from '@renderer/components/Sidebar.vue'
import TitleBar from '@renderer/components/TitleBar.vue'
```

- [ ] **Step 14: 批量提交**

```bash
git add src/renderer/
git commit -m "refactor: update all import paths from @/ to @renderer/"
```

---

### Task 8: 更新 electron-builder.yml 配置

**Files:**
- Modify: `d:\DevelopProject\player\electron-builder.yml`

- [ ] **Step 1: 读取并更新配置**

当前内容：

```yaml
appId: com.jplayer.desktop
productName: JPlayer
copyright: Copyright © 2026

directories:
  output: release
  buildResources: build

files:
  - dist/**/*
  - electron/**/*
  - package.json

win:
  target:
    - target: nsis
      arch:
        - x64
  icon: public/icon.ico
  requestedExecutionLevel: asInvoker

nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
```

覆盖 `d:\DevelopProject\player\electron-builder.yml`：

```yaml
appId: com.jplayer.desktop
productName: JPlayer
copyright: Copyright © 2026

directories:
  output: release
  buildResources: build

files:
  - out/**/*
  - package.json

win:
  target:
    - target: nsis
      arch:
        - x64
  icon: public/icon.ico
  requestedExecutionLevel: asInvoker

nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
```

关键变更：
- `dist/**/*` 和 `electron/**/*` → `out/**/*`
- 构建输出目录从 `dist/` 改为 `out/`
- electron-vite 会输出到 `out/` 目录，包含 main、preload、renderer

- [ ] **Step 2: 提交**

```bash
git add electron-builder.yml
git commit -m "chore: update electron-builder config for electron-vite output directory"
```

---

### Task 9: 删除旧的 Vite 配置文件

**Files:**
- Delete: `d:\DevelopProject\player\vite.config.js`

- [ ] **Step 1: 删除 vite.config.js**

该文件已被 `electron.vite.config.js` 替代，可以删除：

```bash
del d:\DevelopProject\player\vite.config.js
```

- [ ] **Step 2: 提交**

```bash
git add -u
git commit -m "chore: remove legacy vite.config.js"
```

---

### Task 10: 验证开发环境

**Files:**
- Test: 开发环境启动

- [ ] **Step 1: 清理并安装依赖**

```bash
cd d:\DevelopProject\player
npm install
```

- [ ] **Step 2: 启动开发环境**

```bash
npm run dev
```

Expected: Electron 窗口正常启动，显示 Jellyfin 登录界面

- [ ] **Step 3: 验证功能**

手动测试以下功能：
- [ ] 登录功能正常
- [ ] 媒体库列表显示正常
- [ ] 点击卡片能打开详情页
- [ ] 播放按钮能调用本地播放器
- [ ] 自定义标题栏按钮（最小化、最大化、关闭）工作正常
- [ ] 无边框窗口样式正确

- [ ] **Step 4: 停止开发服务器**

```bash
# 按 Ctrl+C 或 StopCommand
```

- [ ] **Step 5: 如果测试通过，提交**

```bash
git add -A
git commit -m "test: verify development environment works with electron-vite"
```

---

### Task 11: 验证生产构建

**Files:**
- Test: 生产构建和打包

- [ ] **Step 1: 执行构建**

```bash
cd d:\DevelopProject\player
npm run build
```

Expected: 成功构建，输出到 `out/` 目录，包含以下结构：

```
out/
├── main/
│   └── index.js
├── preload/
│   └── index.js
└── renderer/
    ├── index.html
    └── assets/
```

- [ ] **Step 2: 预览生产构建**

```bash
npm run preview
```

Expected: Electron 窗口启动，加载静态文件（非开发服务器）

- [ ] **Step 3: 执行打包**

```bash
npm run electron:build
```

Expected: electron-builder 打包成功，生成安装包到 `release/` 目录

- [ ] **Step 4: 验证打包结果**

检查 `release/` 目录是否生成安装包：

```bash
dir release\*.exe
```

- [ ] **Step 5: 如果构建成功，提交**

```bash
git add -A
git commit -m "test: verify production build and packaging with electron-vite"
```

---

### Task 12: 清理和优化

**Files:**
- Verify: 项目结构完整性
- Modify: `d:\DevelopProject\player\.gitignore` (如需)

- [ ] **Step 1: 检查 .gitignore**

确保 `.gitignore` 包含以下条目：

```
out/
release/
dist/
node_modules/
```

如果缺失，追加到 `.gitignore` 文件末尾。

- [ ] **Step 2: 验证项目结构**

确认最终目录结构：

```
player/
├── src/
│   ├── main/
│   │   ├── index.js
│   │   ├── ipc-handlers.js
│   │   └── file-opener.js
│   ├── preload/
│   │   └── index.js
│   └── renderer/
│       ├── main.js
│       ├── App.vue
│       ├── components/
│       ├── views/
│       ├── stores/
│       ├── services/
│       ├── utils/
│       └── styles/
├── public/
│   ├── icon.ico
│   ├── icon.png
│   └── icon.svg
├── electron.vite.config.js
├── electron-builder.yml
├── index.html
└── package.json
```

- [ ] **Step 3: 最终提交**

```bash
git add -A
git commit -m "chore: cleanup and finalize electron-vite migration"
```

---

## 验证清单

迁移完成后，逐项验证：

- [ ] `npm run dev` 正常启动开发环境
- [ ] 登录页面显示和功能正常
- [ ] 媒体库动态加载正常
- [ ] 海报图片显示正常（含回退机制）
- [ ] 排序和分页功能正常
- [ ] 详情页图片和信息展示正常
- [ ] 播放按钮调用本地播放器成功
- [ ] 自定义标题栏按钮工作正常
- [ ] 无边框窗口样式正确
- [ ] 退出登录和重新登录正常
- [ ] `npm run build` 构建成功
- [ ] `npm run preview` 预览正常
- [ ] `npm run electron:build` 打包成功
- [ ] 安装包能正常安装和运行
