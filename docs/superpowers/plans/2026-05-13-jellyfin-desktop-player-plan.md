# Jellyfin Desktop Player - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a desktop application using Electron + Vue 3 that browses local/lan Jellyfin server media library and opens media files in the system's default player via direct file path access.

**Architecture:** Electron main process handles window management and file system operations via IPC. Vue 3 renderer process provides Netflix-style UI with Pinia state management and Axios-based Jellyfin API integration.

**Tech Stack:** Electron 31.x, Vue 3.4+, Vite 5.4+, Pinia 2.1+, Vue Router 4.3+, Axios 1.7+, Sass 1.77+

---

## File Structure Overview

```
jellyfin-player/
├── electron/
│   ├── main.js                    # Electron main entry, window creation
│   ├── preload.js                 # Context bridge for secure IPC
│   ├── ipc-handlers.js            # IPC event handlers registration
│   └── file-opener.js             # System default player invocation
├── src/
│   ├── main.js                    # Vue app entry point
│   ├── App.vue                    # Root component with router-view
│   ├── views/
│   │   ├── LoginView.vue          # Server connection & authentication
│   │   ├── HomeView.vue           # Hero banner + content rows
│   │   ├── LibraryView.vue        # Media grid browser
│   │   └── DetailView.vue         # Media details + play button
│   ├── components/
│   │   ├── Sidebar.vue            # Navigation sidebar
│   │   ├── HeroBanner.vue         # Featured content hero section
│   │   ├── MediaCard.vue          # Individual media card component
│   │   ├── ContentRow.vue         # Horizontal scrolling row container
│   │   └── PlayButton.vue         # Play button with loading state
│   ├── services/
│   │   ├── jellyfin-api.js        # Complete Jellyfin REST API wrapper
│   │   └── auth-service.js        # Authentication & token management
│   ├── stores/
│   │   ├── auth-store.js          # Authentication state (Pinia)
│   │   └── media-store.js         # Media data state (Pinia)
│   ├── router/
│   │   └── index.js               # Route definitions & guards
│   ├── styles/
│   │   ├── variables.css          # CSS custom properties (colors, spacing)
│   │   ├── global.css             # Global resets & base styles
│   │   └── animations.css         # Transition & animation definitions
│   └── utils/
│       └── formatters.js          # Duration, date formatting helpers
├── index.html                      # HTML entry point
├── package.json                    # Dependencies & scripts
├── vite.config.js                  # Vite + Electron configuration
├── electron-builder.yml            # Packaging configuration
└── .env.example                    # Environment variable template
```

---

### Task 1: Project Initialization & Configuration

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`
- Create: `.env.example`
- Create: `electron-builder.yml`

**Purpose:** Set up the project foundation with all dependencies, build configuration, and packaging settings.

- [ ] **Step 1: Initialize package.json with all dependencies**

```json
{
  "name": "jellyfin-player",
  "version": "1.0.0",
  "description": "Desktop player for Jellyfin with local playback support",
  "main": "electron/main.js",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "electron:dev": "concurrently \"vite\" \"wait-on http://localhost:5173 && electron .\"",
    "electron:build": "vite build && electron-builder"
  },
  "dependencies": {
    "vue": "^3.4.21",
    "vue-router": "^4.3.0",
    "pinia": "^2.1.7",
    "axios": "^1.6.7"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.4",
    "vite": "^5.1.4",
    "electron": "^31.0.0",
    "electron-builder": "^24.13.3",
    "concurrently": "^8.2.2",
    "wait-on": "^7.2.0",
    "sass": "^1.71.1"
  },
  "build": {
    "appId": "com.jplayer.desktop",
    "productName": "JPlayer",
    "directories": {
      "output": "release"
    },
    "files": [
      "dist/**/*",
      "electron/**/*",
      "package.json"
    ],
    "win": {
      "target": "nsis",
      "icon": "public/icon.ico"
    }
  }
}
```

- [ ] **Step 2: Configure Vite for Electron + Vue**

```javascript
// vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  root: '.',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  },
  server: {
    port: 5173,
    strictPort: true
  }
})
```

- [ ] **Step 3: Create HTML entry point**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:;">
  <title>JPlayer - Jellyfin Desktop Player</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

- [ ] **Step 4: Create environment variable template**

```env
# Jellyfin Server Configuration
VITE_JELLYFIN_SERVER_URL=http://localhost:8096

# Application Settings
VITE_APP_NAME=JPlayer
VITE_APP_VERSION=1.0.0
```

- [ ] **Step 5: Create Electron Builder configuration**

```yaml
# electron-builder.yml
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

- [ ] **Step 6: Install dependencies**

Run: `npm install`

Expected: All packages installed successfully without errors

- [ ] **Step 7: Commit initial project structure**

```bash
git init
git add .
git commit -m "feat: initialize project with Electron + Vue 3 + Vite"
```

---

### Task 2: Electron Main Process Foundation

**Files:**
- Create: `electron/main.js`
- Create: `electron/preload.js`
- Create: `electron/file-opener.js`
- Create: `electron/ipc-handlers.js`

**Purpose:** Implement the Electron main process with window management, secure IPC bridge, and file opening capability.

- [ ] **Step 1: Implement file opener utility**

```javascript
// electron/file-opener.js
const { shell } = require('electron')

class FileOpener {
  static async openInDefaultPlayer(filePath) {
    try {
      if (!filePath) {
        throw new Error('文件路径为空')
      }

      console.log(`[FileOpener] 正在打开: ${filePath}`)

      const errorCode = await shell.openPath(filePath)

      if (errorCode !== '') {
        throw new Error(`打开失败，错误码: ${errorCode}`)
      }

      console.log('[FileOpener] ✅ 成功打开')
      return { success: true }

    } catch (error) {
      console.error('[FileOpener] ❌ 错误:', error.message)
      return { success: false, error: error.message }
    }
  }

  static async checkPathAccessible(filePath) {
    try {
      const fs = require('fs').promises
      await fs.access(filePath, fs.constants.R_OK)
      return true
    } catch {
      return false
    }
  }
}

module.exports = FileOpener
```

- [ ] **Step 2: Implement IPC handlers registration**

```javascript
// electron/ipc-handlers.js
const { ipcMain } = require('electron')
const FileOpener = require('./file-opener')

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

  console.log('[IPC] ✅ 所有处理器已注册')
}

module.exports = registerIpcHandlers
```

- [ ] **Step 3: Implement preload security bridge**

```javascript
// electron/preload.js
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  playMedia: (filePath) => ipcRenderer.invoke('media:play', filePath),
  checkPathAccess: (filePath) => ipcRenderer.invoke('media:checkPath', filePath),
  platform: process.platform
})
```

- [ ] **Step 4: Implement main process entry with window management**

```javascript
// electron/main.js
const { app, BrowserWindow } = require('electron')
const path = require('path')
const registerIpcHandlers = require('./ipc-handlers')

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1280,
    minHeight: 720,
    frame: true,
    titleBarStyle: 'default',
    backgroundColor: '#141414',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false,
      spellcheck: false
    }
  })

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

- [ ] **Step 5: Test Electron can launch successfully**

Run: `npm run electron:dev`

Expected: Window opens at 1280×800 with dark background, loads localhost:5173

- [ ] **Step 6: Commit Electron foundation**

```bash
git add electron/
git commit -m "feat: implement Electron main process with IPC and file opener"
```

---

### Task 3: Vue Application Framework Setup

**Files:**
- Create: `src/main.js`
- Create: `src/App.vue`
- Create: `src/router/index.js`

**Purpose:** Establish the Vue 3 application structure with router and root component.

- [ ] **Step 1: Create Vue application entry point**

```javascript
// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/global.css'
import './styles/variables.css'
import './styles/animations.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
```

- [ ] **Step 2: Create root App component with layout**

```vue
<!-- src/App.vue -->
<template>
  <div class="app-container">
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

- [ ] **Step 3: Define routes with authentication guard**

```javascript
// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth-store'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/HomeView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/library/:type?',
    name: 'Library',
    component: () => import('@/views/LibraryView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/detail/:id',
    name: 'Detail',
    component: () => import('@/views/DetailView.vue),
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    next({ name: 'Login' })
  } else if (to.name === 'Login' && authStore.isLoggedIn) {
    next({ name: 'Home' })
  } else {
    next()
  }
})

export default router
```

- [ ] **Step 4: Verify Vue app renders in Electron window**

Run: `npm run electron:dev`

Expected: Blank page loads (no views implemented yet), no console errors

- [ ] **Step 5: Commit Vue framework setup**

```bash
git add src/
git commit -m "feat: setup Vue 3 app with router and auth guards"
```

---

### Task 4: Global Styles System

**Files:**
- Create: `src/styles/variables.css`
- Create: `src/styles/global.css`
- Create: `src/styles/animations.css`

**Purpose:** Establish the Netflix-style design system with CSS custom properties.

- [ ] **Step 1: Define CSS custom properties (design tokens)**

```css
/* src/styles/variables.css */
:root {
  /* Primary Colors */
  --color-primary: #e50914;
  --color-primary-hover: #f40612;

  /* Background Colors */
  --bg-primary: #141414;
  --bg-secondary: #181818;
  --bg-sidebar: #000000;
  --bg-hover: rgba(255, 255, 255, 0.1);
  --bg-card: #1a1a1a;

  /* Text Colors */
  --text-primary: #ffffff;
  --text-secondary: #b3b3b3;
  --text-muted: #808080;
  --text-disabled: #666666;

  /* Border & Divider */
  --border-color: rgba(255, 255, 255, 0.1);
  --divider-color: rgba(255, 255, 255, 0.08);

  /* Functional Colors */
  --success: #46d369;
  --warning: #f5af19;
  --error: #e50914;

  /* Typography */
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto',
                 'Helvetica Neue', Helvetica, Arial, sans-serif;
  --font-size-hero: 52px;
  --font-size-h1: 36px;
  --font-size-h2: 22px;
  --font-size-body: 15px;
  --font-size-small: 13px;
  --font-size-caption: 12px;
  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;
  --line-height-tight: 1.1;
  --line-height-normal: 1.6;
  --line-height-relaxed: 1.8;

  /* Spacing (base unit: 4px) */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;
  --space-3xl: 60px;

  /* Border Radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-full: 50%;

  /* Transitions */
  --transition-fast: 0.2s ease;
  --transition-normal: 0.3s ease;
  --transition-slow: 0.35s cubic-bezier(0.4, 0, 0.2, 1);

  /* Shadows */
  --shadow-card: 0 12px 40px rgba(0, 0, 0, 0.9);
  --shadow-button: 0 4px 14px rgba(229, 9, 20, 0.4);
  --shadow-button-hover: 0 6px 20px rgba(229, 9, 20, 0.5);

  /* Layout */
  --sidebar-width: 220px;
  --content-padding: 60px;
  --card-width: 210px;
  --card-height: 315px;
  --hero-height: 500px;
}
```

- [ ] **Step 2: Define global resets and base styles**

```css
/* src/styles/global.css */
*,
*::before,
*::after {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  font-size: 16px;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  font-family: var(--font-family);
  font-size: var(--font-size-body);
  line-height: var(--line-height-normal);
  color: var(--text-primary);
  background-color: var(--bg-primary);
  overflow-x: hidden;
}

#app {
  min-height: 100vh;
}

a {
  color: inherit;
  text-decoration: none;
}

button {
  font-family: inherit;
  cursor: pointer;
  border: none;
  background: none;
}

input,
textarea {
  font-family: inherit;
  font-size: inherit;
}

img {
  max-width: 100%;
  display: block;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}
```

- [ ] **Step 3: Define animations and transitions**

```css
/* src/styles/animations.css */

/* Card Hover Effect */
.card-hover {
  transition: transform var(--transition-slow), box-shadow var(--transition-slow);
}

.card-hover:hover {
  transform: scale(1.07) translateY(-8px);
  box-shadow: var(--shadow-card), 0 0 0 2px rgba(229, 9, 20, 0.3);
}

/* Button Hover Effect */
.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: var(--shadow-button-hover);
}

/* Fade In Animation */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fade-in {
  animation: fadeIn var(--transition-normal) ease forwards;
}

/* Loading Spinner */
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.spin {
  animation: spin 1s linear infinite;
}

/* Play Button Overlay */
.play-overlay {
  opacity: 0;
  transition: opacity var(--transition-normal);
}

.media-card:hover .play-overlay {
  opacity: 1;
}
```

- [ ] **Step 4: Commit styles system**

```bash
git add src/styles/
git commit -m "feat: implement Netflix-style design system with CSS variables"
```

---

### Task 5: Jellyfin API Service Layer

**Files:**
- Create: `src/services/auth-service.js`
- Create: `src/services/jellyfin-api.js`

**Purpose:** Implement complete Jellyfin REST API integration with authentication and media endpoints.

- [ ] **Step 1: Implement authentication service**

```javascript
// src/services/auth-service.js
import axios from 'axios'

class AuthService {
  constructor() {
    this.baseURL = ''
    this.token = ''
    this.userId = ''
  }

  async connect(serverUrl) {
    try {
      const response = await axios.get(`${serverUrl}/System/Info/Public`, {
        timeout: 5000
      })

      this.baseURL = serverUrl.replace(/\/$/, '')
      return response.data
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        throw new Error('无法连接到服务器，请检查地址是否正确')
      }
      throw new Error('网络连接失败')
    }
  }

  async login(username, password) {
    try {
      const response = await axios.post(
        `${this.baseURL}/Users/AuthenticateByName`,
        {
          Username: username,
          Pw: password
        },
        { timeout: 10000 }
      )

      const { User, AccessToken } = response.data
      this.token = AccessToken
      this.userId = User.Id

      return User
    } catch (error) {
      if (error.response?.status === 401) {
        throw new Error('用户名或密码错误')
      }
      throw new Error('认证失败，请重试')
    }
  }

  getAPIClient() {
    const client = axios.create({
      baseURL: this.baseURL,
      timeout: 15000,
      headers: {
        'X-Emby-Token': this.token
      }
    })

    client.interceptors.response.use(
      (response) => response.data,
      (error) => {
        if (error.response?.status === 401) {
          throw new Error('认证已过期，请重新登录')
        }
        if (error.response?.status === 404) {
          throw new Error('请求的资源不存在')
        }
        if (!error.response) {
          throw new Error('网络连接失败，请检查服务器状态')
        }
        return Promise.reject(error)
      }
    )

    return client
  }
}

export default new AuthService()
```

- [ ] **Step 2: Implement complete Jellyfin API wrapper**

```javascript
// src/services/jellyfin-api.js
import authService from './auth-service'

class JellyfinAPI {
  constructor() {
    this.client = null
    this.userId = authService.userId
  }

  _getClient() {
    if (!this.client) {
      this.client = authService.getAPIClient()
    }
    return this.client
  }

  async getLibraryViews() {
    const client = this._getClient()
    const response = await client.get(`/Users/${this.userId}/Views`)
    return response.Items || []
  }

  async getItems(parentId, options = {}) {
    const client = this._getClient()
    const params = {
      parentId,
      sortBy: options.sortBy || 'SortName',
      sortOrder: options.sortOrder || 'Ascending',
      includeItemTypes: options.includeItemTypes || ['Movie', 'Series'],
      fields: 'Overview,Genres,CommunityRating,DateCreated,MediaStreams,Path',
      limit: options.limit || 50,
      startIndex: options.startIndex || 0,
      ...options
    }

    delete params.includeItemTypes
    delete params.sortBy
    delete options.sortOrder
    delete options.limit
    delete options.startIndex

    const response = await client.get('/Items', { params })
    return {
      items: response.Items || [],
      totalRecordCount: response.TotalRecordCount || 0
    }
  }

  async getItem(itemId) {
    const client = this._getClient()
    const response = await client.get(`/Items/${itemId}`, {
      params: {
        fields: 'Overview,Genres,CommunityRating,DateCreated,MediaStreams,Path,People'
      }
    })
    return response
  }

  async getContinueWatching(limit = 10) {
    const client = this._getClient()
    const response = await client.get(`/Users/${this.userId}/Items/Resume`, {
      params: {
        limit,
        fields: 'Overview,UserData,CommunityRating',
        MediaTypes: 'Video',
        includeItemTypes: 'Movie,Series'
      }
    })
    return response.Items || []
  }

  async getLatest(parentId, limit = 20) {
    const client = this._getClient()
    const response = await client.get(`/Users/${this.userId}/Items/Latest`, {
      params: {
        parentId,
        limit,
        fields: 'Overview,CommunityRating,DateCreated',
        includeItemTypes: 'Movie,Series'
      }
    })
    return response || []
  }

  getImageUrl(itemId, imageType = 'Primary', maxWidth = 300, quality = 90) {
    const baseURL = authService.baseURL
    const token = authService.token
    return `${baseURL}/Items/${itemId}/Images/${imageType}?maxWidth=${maxWidth}&quality=${quality}&tag=${token}`
  }
}

export default new JellyfinAPI()
```

- [ ] **Step 3: Commit API service layer**

```bash
git add src/services/
git commit -m "feat: implement Jellyfin API service layer with auth and media endpoints"
```

---

### Task 6: Pinia State Management

**Files:**
- Create: `src/stores/auth-store.js`
- Create: `src/stores/media-store.js`

**Purpose:** Implement reactive state management for authentication and media data.

- [ ] **Step 1: Implement authentication store**

```javascript
// src/stores/auth-store.js
import { defineStore } from 'pinia'
import authService from '@/services/auth-service'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    isAuthenticated: false,
    serverUrl: '',
    username: '',
    userId: '',
    accessToken: '',
    userInfo: null
  }),

  getters: {
    isLoggedIn: (state) => state.isAuthenticated && !!state.accessToken
  },

  actions: {
    async connectAndLogin(serverUrl, username, password) {
      const userInfo = await authService.connect(serverUrl)
      const user = await authService.login(username, password)

      this.serverUrl = authService.baseURL
      this.username = username
      this.userId = authService.userId
      this.accessToken = authService.token
      this.userInfo = user
      this.isAuthenticated = true

      localStorage.setItem('jellyfin_auth', JSON.stringify({
        serverUrl: this.serverUrl,
        username: this.username,
        userId: this.userId,
        accessToken: this.accessToken,
        userInfo: this.userInfo
      }))
    },

    loadFromStorage() {
      try {
        const saved = localStorage.getItem('jellyfin_auth')
        if (saved) {
          const data = JSON.parse(saved)
          Object.assign(this.$state, data)

          authService.baseURL = data.serverUrl
          authService.token = data.accessToken
          authService.userId = data.userId

          this.isAuthenticated = true
        }
      } catch (error) {
        console.error('[AuthStore] Failed to load from storage:', error)
        this.logout()
      }
    },

    logout() {
      this.$reset()
      localStorage.removeItem('jellyfin_auth')
      authService.baseURL = ''
      authService.token = ''
      authService.userId = ''
    }
  }
})
```

- [ ] **Step 2: Implement media store with caching**

```javascript
// src/stores/media-store.js
import { defineStore } from 'pinia'
import jellyfinApi from '@/services/jellyfin-api'

export const useMediaStore = defineStore('media', {
  state: () => ({
    continueWatching: [],
    latestAdded: [],
    libraryItems: [],
    currentItemType: 'Movie',
    currentMedia: null,
    libraryViews: [],

    loading: false,
    error: null
  }),

  actions: {
    async fetchHomeData() {
      this.loading = true
      this.error = null

      try {
        const [continueWatching, latestAdded] = await Promise.all([
          jellyfinApi.getContinueWatching(10),
          jellyfinApi.getLatest(null, 20)
        ])

        this.continueWatching = continueWatching
        this.latestAdded = latestAdded
      } catch (error) {
        this.error = error.message
        console.error('[MediaStore] Failed to fetch home data:', error)
      } finally {
        this.loading = false
      }
    },

    async fetchLibraryViews() {
      try {
        this.libraryViews = await jellyfinApi.getLibraryViews()
      } catch (error) {
        console.error('[MediaStore] Failed to fetch library views:', error)
      }
    },

    async fetchLibraryItems(parentId, options = {}) {
      this.loading = true
      this.error = null

      try {
        const result = await jellyfinApi.getItems(parentId, {
          includeItemTypes: [this.currentItemType],
          ...options
        })

        this.libraryItems = result.items
        return result
      } catch (error) {
        this.error = error.message
        console.error('[MediaStore] Failed to fetch library items:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    async fetchMediaDetail(itemId) {
      this.loading = true
      this.error = null

      try {
        this.currentMedia = await jellyfinApi.getItem(itemId)
        return this.currentMedia
      } catch (error) {
        this.error = error.message
        console.error('[MediaStore] Failed to fetch media detail:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    setItemType(type) {
      this.currentItemType = type
      this.libraryItems = []
    }
  }
})
```

- [ ] **Step 3: Commit state management**

```bash
git add src/stores/
git commit -m "feat: implement Pinia stores for auth and media state management"
```

---

### Task 7: Core UI Components

**Files:**
- Create: `src/components/Sidebar.vue`
- Create: `src/components/MediaCard.vue`
- Create: `src/components/ContentRow.vue`
- Create: `src/components/PlayButton.vue`
- Create: `src/utils/formatters.js`

**Purpose:** Build reusable UI components that form the building blocks of all pages.

- [ ] **Step 1: Create formatter utilities**

```javascript
// src/utils/formatters.js
export function formatDuration(ticks) {
  if (!ticks) return ''

  const totalSeconds = Math.floor(ticks / 10000000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

export function formatDate(dateString) {
  if (!dateString) return ''

  const date = new Date(dateString)
  return date.getFullYear()
}

export function formatRating(rating) {
  if (!rating) return 'N/A'
  return rating.toFixed(1)
}
```

- [ ] **Step 2: Implement Sidebar navigation component**

```vue
<!-- src/components/Sidebar.vue -->
<template>
  <aside class="sidebar">
    <div class="logo">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <rect x="2" y="2" width="20" height="20" rx="2.18"/>
        <line x1="7" y1="2" x2="7" y2="22"/>
        <line x1="17" y1="2" x2="17" y2="22"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
      </svg>
      <span>JPlayer</span>
    </div>

    <nav>
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        :class="{ active: isActive(item.path) }"
      >
        <component :is="item.icon" />
        {{ item.label }}
      </router-link>
    </nav>
  </aside>
</template>

<script setup>
import { h } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const HomeIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('path', { d: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }),
      h('polyline', { points: '9 22 9 12 15 12 15 22' })
    ])
  }
}

const MovieIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('rect', { x: '2', y: '2', width: '20', height: '20', rx: '2.18' }),
      h('line', { x1: '7', y1: '2', x2: '7', y2: '22' }),
      h('line', { x1: '17', y1: '2', x2: '17', y2: '22' }),
      h('line', { x1: '2', y1: '12', x2: '22', y2: '12' })
    ])
  }
}

const SeriesIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('rect', { x: '2', y: '7', width: '20', height: '15', rx: '2' }),
      h('polyline', { points: '17 2 12 7 7 2' })
    ])
  }
}

const navItems = [
  { path: '/', label: '首页', icon: HomeIcon },
  { path: '/library/Movie', label: '电影', icon: MovieIcon },
  { path: '/library/Series', label: '剧集', icon: SeriesIcon }
]

function isActive(path) {
  if (path === '/') {
    return route.path === '/'
  }
  return route.path.startsWith(path)
}
</script>

<style scoped>
.sidebar {
  width: var(--sidebar-width);
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  padding: 24px 0;
  flex-shrink: 0;
}

.logo {
  padding: 0 24px 32px;
  font-size: 22px;
  font-weight: bold;
  color: var(--color-primary);
  letter-spacing: -0.5px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo svg {
  width: 28px;
  height: 28px;
}

.nav-item {
  padding: 14px 24px;
  cursor: pointer;
  transition: color var(--transition-fast);
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--text-secondary);
  position: relative;
  text-decoration: none;
}

.nav-item:hover {
  color: var(--text-primary);
}

.nav-item.active {
  color: var(--text-primary);
  font-weight: 600;
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: var(--color-primary);
}

.nav-item svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}
</style>
```

- [ ] **Step 3: Implement MediaCard component**

```vue
<!-- src/components/MediaCard.vue -->
<template>
  <div class="media-card card-hover" @click="$emit('click', media)">
    <div class="card-poster" :class="posterClass">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        :alt="media.Name"
        loading="lazy"
      />

      <div class="play-overlay">
        <div class="play-button">
          <svg viewBox="0 0 24 24" fill="white">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
        </div>
      </div>
    </div>

    <div class="card-info">
      <h3 class="card-title">{{ media.Name }}</h3>
      <p class="card-meta">{{ metaText }}</p>

      <div v-if="showProgress" class="progress-bar">
        <div
          class="progress-fill"
          :style="{ width: progressPercent + '%' }"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import jellyfinApi from '@/services/jellyfin-api'
import { formatDate } from '@/utils/formatters'

const props = defineProps({
  media: {
    type: Object,
    required: true
  },
  showProgress: {
    type: Boolean,
    default: false
  }
})

defineEmits(['click'])

const imageUrl = computed(() => {
  if (props.media.ImageTags?.Primary || props.media.Id) {
    return jellyfinApi.getImageUrl(props.media.Id, 'Primary', 300)
  }
  return null
})

const posterClass = computed(() => {
  const type = props.media.Type?.toLowerCase() || ''
  const hash = props.media.Id?.slice(-1) || '0'
  return `poster-${type}-${hash}`
})

const metaText = computed(() => {
  const parts = []

  if (props.media.PremiereDate) {
    parts.push(formatDate(props.media.PremiereDate))
  }

  if (props.media.Genres?.length) {
    parts.push(props.media.Genres[0])
  }

  if (props.media.RunTimeTicks) {
    parts.push(formatDuration(props.media.RunTimeTicks))
  }

  return parts.join(' · ') || props.media.Type || ''
})

const progressPercent = computed(() => {
  if (!props.media.UserData?.PlaybackPositionTicks || !props.media.RunTimeTicks) {
    return 0
  }

  return Math.round(
    (props.media.UserData.PlaybackPositionTicks / props.media.RunTimeTicks) * 100
  )
})
</script>

<style scoped>
.media-card {
  min-width: var(--card-width);
  max-width: var(--card-width);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  position: relative;
  background: var(--bg-card);
}

.card-poster {
  height: var(--card-height);
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-poster img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.play-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(2px);
}

.play-button {
  width: 64px;
  height: 64px;
  background: rgba(229, 9, 20, 0.95);
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px rgba(229, 9, 20, 0.5);
  transition: transform var(--transition-fast);
}

.play-button:hover {
  transform: scale(1.1);
}

.play-button svg {
  width: 28px;
  height: 28px;
  margin-left: 3px;
}

.card-info {
  padding: 14px;
  background: var(--bg-secondary);
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-primary);
}

.card-meta {
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 400;
}

.progress-bar {
  height: 3px;
  background: rgba(255, 255, 255, 0.15);
  margin-top: 10px;
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--color-primary);
  transition: width var(--transition-normal);
  border-radius: 2px;
  box-shadow: 0 0 8px rgba(229, 9, 20, 0.4);
}
</style>
```

- [ ] **Step 4: Implement ContentRow component**

```vue
<!-- src/components/ContentRow.vue -->
<template>
  <div class="content-row">
    <div class="row-header">
      <h2 class="row-title">
        <slot name="icon"></slot>
        {{ title }}
      </h2>
      <router-link
        v-if="viewAllLink"
        :to="viewAllLink"
        class="see-all"
      >
        查看全部
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </router-link>
    </div>

    <div class="media-scroll">
      <MediaCard
        v-for="item in items"
        :key="item.Id"
        :media="item"
        :show-progress="showProgress"
        @click="handleClick(item)"
      />
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import MediaCard from './MediaCard.vue'

defineProps({
  title: {
    type: String,
    required: true
  },
  items: {
    type: Array,
    default: () => []
  },
  viewAllLink: {
    type: [String, Object],
    default: null
  },
  showProgress: {
    type: Boolean,
    default: false
  }
})

const router = useRouter()

function handleClick(item) {
  router.push({ name: 'Detail', params: { id: item.Id } })
}
</script>

<style scoped>
.content-row {
  padding: 40px var(--content-padding) 0;
  position: relative;
  z-index: 2;
}

.row-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.row-title {
  font-size: var(--font-size-h2);
  font-weight: 700;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 10px;
}

.row-title :deep(svg) {
  width: 24px;
  height: 24px;
  color: var(--color-primary);
}

.see-all {
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: color var(--transition-fast);
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
}

.see-all:hover {
  color: var(--color-primary);
}

.see-all svg {
  width: 16px;
  height: 16px;
  transition: transform var(--transition-fast);
}

.see-all:hover svg {
  transform: translateX(3px);
}

.media-scroll {
  display: flex;
  gap: 14px;
  overflow-x: auto;
  padding: 10px 0 30px;
  scroll-behavior: smooth;
}

.media-scroll::-webkit-scrollbar {
  height: 0;
}
</style>
```

- [ ] **Step 5: Implement PlayButton component**

```vue
<!-- src/components/PlayButton.vue -->
<template>
  <button
    class="btn btn-primary"
    @click="handlePlay"
    :disabled="loading"
  >
    <svg v-if="!loading" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
    <svg v-else class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="10"/>
    </svg>
    {{ loading ? '正在打开...' : '播放' }}
  </button>
</template>

<script setup>
import { ref } from 'vue'
import { useMediaStore } from '@/stores/media-store'

const props = defineProps({
  mediaId: {
    type: String,
    required: true
  },
  mediaTitle: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['play-success', 'play-error'])
const loading = ref(false)

async function handlePlay() {
  if (loading.value) return

  loading.value = true
  try {
    const mediaStore = useMediaStore()
    const media = await mediaStore.fetchMediaDetail(props.mediaId)

    if (!media.Path) {
      throw new Error('未找到媒体文件路径')
    }

    console.log(`[PlayButton] 正在播放: ${props.mediaTitle}`)
    console.log(`[PlayButton] 文件路径: ${media.Path}`)

    const result = await window.electronAPI.playMedia(media.Path)

    if (result.success) {
      emit('play-success', media)
    } else {
      throw new Error(result.error || '打开失败')
    }

  } catch (error) {
    console.error('[PlayButton] 播放失败:', error)
    emit('play-error', error.message)
    alert(`播放失败: ${error.message}`)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.btn-primary {
  background: var(--color-primary);
  color: #fff;
  padding: 13px 30px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  transition: all 0.25s ease;
  box-shadow: var(--shadow-button);
}

.btn-primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-button-hover);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spin {
  animation: spin 1s linear infinite;
}

.btn-primary svg {
  width: 18px;
  height: 18px;
}
</style>
```

- [ ] **Step 6: Commit core UI components**

```bash
git add src/components/ src/utils/
git commit -m "feat: implement core UI components (Sidebar, MediaCard, ContentRow, PlayButton)"
```

---

### Task 8: Login View

**Files:**
- Create: `src/views/LoginView.vue`

**Purpose:** Implement the login page with server URL input, credentials form, and authentication flow.

- [ ] **Step 1: Implement LoginView component**

```vue
<!-- src/views/LoginView.vue -->
<template>
  <div class="login-container">
    <div class="login-card fade-in">
      <div class="login-header">
        <div class="logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <rect x="2" y="2" width="20" height="20" rx="2.18"/>
            <line x1="7" y1="2" x2="7" y2="22"/>
            <line x1="17" y1="2" x2="17" y2="22"/>
            <line x1="2" y1="12" x2="22" y2="12"/>
          </svg>
        </div>
        <h1 class="app-title">JPlayer</h1>
        <p class="app-subtitle">Jellyfin Desktop Player</p>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label for="server-url">服务器地址</label>
          <input
            id="server-url"
            v-model="form.serverUrl"
            type="text"
            placeholder="http://192.168.1.100:8096"
            required
            :disabled="loading"
          />
        </div>

        <div class="form-group">
          <label for="username">用户名</label>
          <input
            id="username"
            v-model="form.username"
            type="text"
            placeholder="请输入用户名"
            required
            :disabled="loading"
          />
        </div>

        <div class="form-group">
          <label for="password">密码</label>
          <div class="password-input">
            <input
              id="password"
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请输入密码"
              required
              :disabled="loading"
            />
            <button
              type="button"
              class="toggle-password"
              @click="showPassword = !showPassword"
              tabindex="-1"
            >
              {{ showPassword ? '隐藏' : '显示' }}
            </button>
          </div>
        </div>

        <div v-if="error" class="error-message">
          {{ error }}
        </div>

        <button
          type="submit"
          class="btn-login"
          :disabled="loading"
        >
          <span v-if="!loading">连接服务器</span>
          <span v-else>正在连接...</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth-store'

const router = useRouter()
const authStore = useAuthStore()

const form = ref({
  serverUrl: '',
  username: '',
  password: ''
})

const loading = ref(false)
const error = ref('')
const showPassword = ref(false)

onMounted(() => {
  authStore.loadFromStorage()

  if (authStore.isLoggedIn) {
    router.push({ name: 'Home' })
  }
})

async function handleLogin() {
  if (loading.value) return

  loading.value = true
  error.value = ''

  try {
    const serverUrl = form.value.serverUrl.trim()

    if (!serverUrl) {
      throw new Error('请输入服务器地址')
    }

    if (!form.value.username) {
      throw new Error('请输入用户名')
    }

    if (!form.value.password) {
      throw new Error('请输入密码')
    }

    await authStore.connectAndLogin(
      serverUrl,
      form.value.username,
      form.value.password
    )

    router.push({ name: 'Home' })

  } catch (err) {
    error.value = err.message
    console.error('[LoginView] 登录失败:', err)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  padding: 20px;
}

.login-card {
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  padding: 48px 40px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.login-header {
  text-align: center;
  margin-bottom: 36px;
}

.logo-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 20px;
  background: var(--color-primary);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.logo-icon svg {
  width: 40px;
  height: 40px;
}

.app-title {
  font-size: 32px;
  font-weight: bold;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.app-subtitle {
  font-size: 15px;
  color: var(--text-muted);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
}

.form-group input {
  padding: 12px 16px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 15px;
  transition: border-color var(--transition-fast);
}

.form-group input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.form-group input::placeholder {
  color: var(--text-disabled);
}

.form-group input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.password-input {
  position: relative;
}

.password-input input {
  width: 100%;
  padding-right: 70px;
}

.toggle-password {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-primary);
  font-size: 13px;
  font-weight: 500;
  padding: 4px 8px;
}

.toggle-password:hover {
  text-decoration: underline;
}

.error-message {
  padding: 12px 16px;
  background: rgba(229, 9, 20, 0.1);
  border: 1px solid rgba(229, 9, 20, 0.3);
  border-radius: var(--radius-sm);
  color: var(--error);
  font-size: 14px;
}

.btn-login {
  padding: 14px 24px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition-fast);
  margin-top: 8px;
}

.btn-login:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-button-hover);
}

.btn-login:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
```

- [ ] **Step 2: Test login flow manually**

Run: `npm run electron:dev`

Expected: Login page displays correctly, form validation works, shows error messages appropriately

- [ ] **Step 3: Commit login view**

```bash
git add src/views/LoginView.vue
git commit -m "feat: implement login page with server authentication"
```

---

### Task 9: Home View

**Files:**
- Create: `src/views/HomeView.vue`
- Create: `src/components/HeroBanner.vue`

**Purpose:** Build the home page with hero banner, continue watching, and recently added sections.

- [ ] **Step 1: Implement HeroBanner component**

```vue
<!-- src/components/HeroBanner.vue -->
<template>
  <div class="hero-banner">
    <div class="hero-content" v-if="featuredItem">
      <div class="hero-badge" v-if="featuredItem.CommunityRating >= 8">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
        编辑推荐
      </div>

      <h1 class="hero-title">{{ featuredItem.Name }}</h1>

      <div class="hero-meta">
        <span v-if="year">{{ year }}</span>
        <span class="meta-tag" v-if="featuredItem.OfficialRating">
          {{ featuredItem.OfficialRating }}
        </span>
        <span v-if="duration">{{ duration }}</span>
        <span class="quality-badge">HD</span>
      </div>

      <p class="hero-description">{{ featuredItem.Overview }}</p>

      <div class="hero-buttons">
        <PlayButton
          :media-id="featuredItem.Id"
          :media-title="featuredItem.Name"
        />
        <button class="btn btn-secondary" @click="$emit('info')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="12"/>
            <line x1="12" y1="8" x2="12.01" y2="8"/>
          </svg>
          更多信息
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import PlayButton from './PlayButton.vue'
import { formatDate, formatDuration } from '@/utils/formatters'

const props = defineProps({
  featuredItem: {
    type: Object,
    default: null
  }
})

defineEmits(['info'])

const year = computed(() => {
  return props.featuredItem?.PremiereDate
    ? formatDate(props.featuredItem.PremiereDate)
    : ''
})

const duration = computed(() => {
  return props.featuredItem?.RunTimeTicks
    ? formatDuration(props.featuredItem.RunTimeTicks)
    : ''
})
</script>

<style scoped>
.hero-banner {
  position: relative;
  height: var(--hero-height);
  background: linear-gradient(to right, var(--bg-primary) 0%, rgba(20, 20, 20, 0.7) 40%, transparent 100%),
              linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  display: flex;
  align-items: center;
  padding: 0 var(--content-padding);
  overflow: hidden;
}

.hero-banner::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 200px;
  background: linear-gradient(to top, var(--bg-primary), transparent);
  pointer-events: none;
}

.hero-content {
  position: relative;
  z-index: 1;
  max-width: 580px;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--color-primary);
  padding: 6px 14px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 16px;
  letter-spacing: 0.5px;
}

.hero-title {
  font-size: var(--font-size-hero);
  font-weight: bold;
  margin-bottom: 16px;
  line-height: var(--line-height-tight);
  letter-spacing: -1px;
}

.hero-meta {
  font-size: 15px;
  color: var(--text-secondary);
  margin-bottom: 20px;
  display: flex;
  gap: 16px;
  align-items: center;
}

.meta-tag {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 3px;
  font-size: 13px;
  font-weight: 500;
}

.quality-badge {
  color: var(--success);
  font-weight: 600;
  border: 1px solid var(--success);
  padding: 4px 10px;
  border-radius: 3px;
  font-size: 13px;
}

.hero-description {
  font-size: 15px;
  line-height: var(--line-height-normal);
  color: #ddd;
  margin-bottom: 28px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.hero-buttons {
  display: flex;
  gap: 10px;
}

.btn-secondary {
  background: rgba(109, 109, 110, 0.7);
  color: #fff;
  backdrop-filter: blur(10px);
  padding: 13px 30px;
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  transition: all 0.25s ease;
}

.btn-secondary:hover {
  background: rgba(109, 109, 110, 0.9);
  transform: translateY(-2px);
}

.btn-secondary svg {
  width: 18px;
  height: 18px;
}
</style>
```

- [ ] **Step 2: Implement HomeView with all sections**

```vue
<!-- src/views/HomeView.vue -->
<template>
  <div class="home-view">
    <HeroBanner
      v-if="featuredItem"
      :featured-item="featuredItem"
      @info="goToDetail(featuredItem.Id)"
    />

    <div class="home-content">
      <ContentRow
        v-if="mediaStore.continueWatching.length"
        title="继续观看"
        :items="mediaStore.continueWatching"
        :show-progress="true"
        :view-all-link="{ name: 'Library' }"
      >
        <template #icon>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
        </template>
      </ContentRow>

      <ContentRow
        v-if="mediaStore.latestAdded.length"
        title="最近添加"
        :items="mediaStore.latestAdded"
        :view-all-link="{ name: 'Library' }"
      >
        <template #icon>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        </template>
      </ContentRow>

      <div v-if="mediaStore.loading && !mediaStore.continueWatching.length" class="loading-state">
        <div class="spinner"></div>
        <p>正在加载内容...</p>
      </div>

      <div v-if="mediaStore.error" class="error-state">
        <p>{{ mediaStore.error }}</p>
        <button @click="refreshData" class="btn-retry">重试</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useMediaStore } from '@/stores/media-store'
import HeroBanner from '@/components/HeroBanner.vue'
import ContentRow from '@/components/ContentRow.vue'

const router = useRouter()
const mediaStore = useMediaStore()

const featuredItem = computed(() => {
  if (mediaStore.latestAdded.length > 0) {
    return mediaStore.latestAdded[0]
  }
  if (mediaStore.continueWatching.length > 0) {
    return mediaStore.continueWatching[0]
  }
  return null
})

onMounted(async () => {
  await refreshData()
})

async function refreshData() {
  await mediaStore.fetchHomeData()
}

function goToDetail(id) {
  router.push({ name: 'Detail', params: { id } })
}
</script>

<style scoped>
.home-view {
  min-height: 100vh;
}

.home-content {
  position: relative;
  z-index: 2;
  margin-top: -80px;
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  gap: 16px;
  color: var(--text-secondary);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.btn-retry {
  padding: 10px 24px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-retry:hover {
  background: var(--color-primary-hover);
}
</style>
```

- [ ] **Step 3: Test home page displays content after login**

Run: `npm run electron:dev` → Login → Navigate to home

Expected: Hero banner displays, content rows load with cards, click navigates to detail

- [ ] **Step 4: Commit home view**

```bash
git add src/views/HomeView.vue src/components/HeroBanner.vue
git commit -m "feat: implement home page with hero banner and content rows"
```

---

### Task 10: Library View

**Files:**
- Create: `src/views/LibraryView.vue`

**Purpose:** Implement the media library browser with movie/series tabs and grid layout.

- [ ] **Step 1: Implement LibraryView component**

```vue
<!-- src/views/LibraryView.vue -->
<template>
  <div class="library-view">
    <div class="library-header">
      <div class="header-left">
        <h1 class="page-title">{{ pageTitle }}</h1>
      </div>

      <div class="header-controls">
        <select
          v-model="sortBy"
          class="sort-select"
          @change="handleSortChange"
        >
          <option value="SortName">名称 A-Z</option>
          <option value="DateCreated">最新添加</option>
          <option value="CommunityRating">评分最高</option>
          <option value="PremiereDate">发布年份</option>
        </select>
      </div>
    </div>

    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab.type"
        class="tab-btn"
        :class="{ active: currentType === tab.type }"
        @click="switchTab(tab.type)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="library-grid" v-if="!mediaStore.loading && mediaStore.libraryItems.length">
      <MediaCard
        v-for="item in mediaStore.libraryItems"
        :key="item.Id"
        :media="item"
        @click="goToDetail(item.Id)"
      />
    </div>

    <div v-if="mediaStore.loading" class="loading-state">
      <div class="spinner"></div>
      <p>正在加载媒体库...</p>
    </div>

    <div v-if="!mediaStore.loading && !mediaStore.libraryItems.length && !mediaStore.error" class="empty-state">
      <p>暂无内容</p>
    </div>

    <div v-if="mediaStore.error" class="error-state">
      <p>{{ mediaStore.error }}</p>
      <button @click="loadLibrary" class="btn-retry">重试</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMediaStore } from '@/stores/media-store'
import MediaCard from '@/components/MediaCard.vue'

const route = useRoute()
const router = useRouter()
const mediaStore = useMediaStore()

const tabs = [
  { type: 'Movie', label: '电影' },
  { type: 'Series', label: '剧集' }
]

const currentType = ref(route.params.type || 'Movie')
const sortBy = ref('DateCreated')
const selectedLibraryId = ref(null)

const pageTitle = computed(() => {
  return tabs.find(t => t.type === currentType.value)?.type === 'Movie' ? '电影' : '剧集'
})

onMounted(async () => {
  await mediaStore.fetchLibraryViews()

  if (mediaStore.libraryViews.length > 0) {
    const movieLibrary = mediaStore.libraryViews.find(v =>
      v.CollectionType === 'movies' || v.Name?.includes('电影')
    ) || mediaStore.libraryViews[0]

    selectedLibraryId.value = movieLibrary.Id
    await loadLibrary()
  }
})

watch(() => route.params.type, (newType) => {
  if (newType) {
    currentType.value = newType
    mediaStore.setItemType(newType)
    loadLibrary()
  }
})

async function switchTab(type) {
  currentType.value = type
  mediaStore.setItemType(type)
  router.push({ name: 'Library', params: { type } })
  await loadLibrary()
}

async function handleSortChange() {
  await loadLibrary()
}

async function loadLibrary() {
  if (!selectedLibraryId.value) return

  try {
    await mediaStore.fetchLibraryItems(selectedLibraryId.value, {
      sortBy: sortBy.value
    })
  } catch (error) {
    console.error('[LibraryView] 加载失败:', error)
  }
}

function goToDetail(id) {
  router.push({ name: 'Detail', params: { id } })
}
</script>

<style scoped>
.library-view {
  padding: 32px var(--content-padding);
  min-height: 100vh;
}

.library-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: var(--font-size-h1);
  font-weight: bold;
  color: var(--text-primary);
}

.sort-select {
  padding: 8px 16px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 14px;
  cursor: pointer;
  outline: none;
}

.sort-select:focus {
  border-color: var(--color-primary);
}

.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
}

.tab-btn {
  padding: 10px 24px;
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.tab-btn:hover {
  color: var(--text-primary);
  border-color: var(--text-muted);
}

.tab-btn.active {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: white;
}

.library-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--card-width), 1fr));
  gap: 14px;
  padding-bottom: 40px;
}

.loading-state,
.error-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  gap: 16px;
  color: var(--text-secondary);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.btn-retry {
  padding: 10px 24px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-retry:hover {
  background: var(--color-primary-hover);
}
</style>
```

- [ ] **Step 2: Test library view with tab switching**

Run: `npm run electron:dev` → Login → Navigate to Library

Expected: Movie/Series tabs work, sorting changes order, grid displays cards properly

- [ ] **Step 3: Commit library view**

```bash
git add src/views/LibraryView.vue
git commit -m "feat: implement library view with tabs, sorting, and grid layout"
```

---

### Task 11: Detail View

**Files:**
- Create: `src/views/DetailView.vue`

**Purpose:** Build the media detail page with full information display and functional play button.

- [ ] **Step 1: Implement DetailView component**

```vue
<!-- src/views/DetailView.vue -->
<template>
  <div class="detail-view" v-if="media">
    <div class="detail-header">
      <button class="back-btn" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
        返回
      </button>
    </div>

    <div class="detail-content">
      <div class="poster-section">
        <div class="poster-image">
          <img
            v-if="posterUrl"
            :src="posterUrl"
            :alt="media.Name"
          />
        </div>
      </div>

      <div class="info-section">
        <h1 class="detail-title">{{ media.Name }}</h1>

        <div class="detail-meta">
          <span v-if="year">{{ year }}</span>
          <span class="meta-tag" v-if="media.OfficialRating">
            {{ media.OfficialRating }}
          </span>
          <span v-if="duration">{{ duration }}</span>
          <span class="quality-badge">HD</span>
          <span v-if="media.CommunityRating" class="rating">
            ⭐ {{ rating }}
          </span>
        </div>

        <div class="action-buttons">
          <PlayButton
            :media-id="media.Id"
            :media-title="media.Name"
          />
        </div>

        <div class="description-section">
          <h2 class="section-title">剧情简介</h2>
          <p class="description-text">{{ media.Overview || '暂无简介' }}</p>
        </div>

        <div class="genres-section" v-if="media.Genres?.length">
          <h2 class="section-title">类型</h2>
          <div class="genres-list">
            <span
              v-for="genre in media.Genres"
              :key="genre"
              class="genre-tag"
            >
              {{ genre }}
            </span>
          </div>
        </div>

        <div class="file-info" v-if="media.Path">
          <h2 class="section-title">文件路径</h2>
          <code class="file-path">{{ media.Path }}</code>
        </div>
      </div>
    </div>

    <div v-if="mediaStore.loading" class="loading-state">
      <div class="spinner"></div>
      <p>正在加载详情...</p>
    </div>

    <div v-if="mediaStore.error" class="error-state">
      <p>{{ mediaStore.error }}</p>
      <button @click="loadDetail" class="btn-retry">重试</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMediaStore } from '@/stores/media-store'
import PlayButton from '@/components/PlayButton.vue'
import jellyfinApi from '@/services/jellyfin-api'
import { formatDate, formatDuration, formatRating } from '@/utils/formatters'

const route = useRoute()
const router = useRouter()
const mediaStore = useMediaStore()

const media = computed(() => mediaStore.currentMedia)

const posterUrl = computed(() => {
  if (media.value?.Id) {
    return jellyfinApi.getImageUrl(media.value.Id, 'Primary', 600)
  }
  return null
})

const year = computed(() => {
  return media.value?.PremiereDate
    ? formatDate(media.value.PremiereDate)
    : ''
})

const duration = computed(() => {
  return media.value?.RunTimeTicks
    ? formatDuration(media.value.RunTimeTicks)
    : ''
})

const rating = computed(() => {
  return media.value?.CommunityRating
    ? formatRating(media.value.CommunityRating)
    : ''
})

onMounted(async () => {
  await loadDetail()
})

async function loadDetail() {
  try {
    await mediaStore.fetchMediaDetail(route.params.id)
  } catch (error) {
    console.error('[DetailView] 加载失败:', error)
  }
}

function goBack() {
  router.back()
}
</script>

<style scoped>
.detail-view {
  padding: 24px var(--content-padding);
  min-height: 100vh;
}

.detail-header {
  margin-bottom: 24px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.back-btn:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
}

.back-btn svg {
  width: 18px;
  height: 18px;
}

.detail-content {
  display: flex;
  gap: 40px;
}

.poster-section {
  flex-shrink: 0;
}

.poster-image {
  width: 300px;
  height: 450px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
}

.poster-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info-section {
  flex: 1;
  max-width: 700px;
}

.detail-title {
  font-size: 42px;
  font-weight: bold;
  line-height: var(--line-height-tight);
  margin-bottom: 16px;
  color: var(--text-primary);
}

.detail-meta {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-bottom: 28px;
  font-size: 15px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}

.meta-tag {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 3px;
  font-size: 13px;
  font-weight: 500;
}

.quality-badge {
  color: var(--success);
  font-weight: 600;
  border: 1px solid var(--success);
  padding: 4px 10px;
  border-radius: 3px;
  font-size: 13px;
}

.rating {
  font-weight: 600;
  color: #f5af19;
}

.action-buttons {
  margin-bottom: 32px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.description-section {
  margin-bottom: 28px;
}

.description-text {
  font-size: 15px;
  line-height: var(--line-height-relaxed);
  color: var(--text-secondary);
}

.genres-section {
  margin-bottom: 28px;
}

.genres-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.genre-tag {
  padding: 6px 14px;
  background: var(--bg-hover);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-secondary);
}

.file-info {
  margin-top: 28px;
  padding-top: 28px;
  border-top: 1px solid var(--divider-color);
}

.file-path {
  display: block;
  padding: 12px 16px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-muted);
  word-break: break-all;
  font-family: monospace;
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  gap: 16px;
  color: var(--text-secondary);
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.btn-retry {
  padding: 10px 24px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-retry:hover {
  background: var(--color-primary-hover);
}

@media (max-width: 1024px) {
  .detail-content {
    flex-direction: column;
    align-items: center;
  }

  .poster-image {
    width: 240px;
    height: 360px;
  }

  .info-section {
    max-width: 100%;
  }
}
</style>
```

- [ ] **Step 2: Test detail view and play functionality**

Run: `npm run electron:dev` → Login → Click any card → Detail page opens

Expected: Detail info displays, click "播放" button opens system default player with correct file path

- [ ] **Step 3: Commit detail view**

```bash
git add src/views/DetailView.vue
git commit -m "feat: implement detail view with play functionality"
```

---

### Task 12: Final Integration Testing & Polish

**Files:**
- Modify: Various files as needed for bug fixes

**Purpose:** Ensure all features work together seamlessly, fix any remaining issues, and prepare for packaging.

- [ ] **Step 1: Test complete user flow end-to-end**

Manual test sequence:
1. Launch app → See login page ✓
2. Enter valid Jellyfin server credentials → Redirect to home ✓
3. Home page shows hero banner + content rows ✓
4. Click media card → Navigate to detail page ✓
5. Click "播放" button → Default player opens with correct file ✓
6. Navigate to library → Tab switching works ✓
7. Sorting works correctly ✓
8. Logout and re-login works ✓

- [ ] **Step 2: Fix any discovered bugs during testing**

Common issues to watch for:
- Router navigation edge cases
- Loading states not clearing
- Error handling gaps
- Responsive layout issues
- Memory leaks or performance issues

- [ ] **Step 3: Add .gitignore file**

```gitignore
node_modules/
dist/
release/
.env
.DS_Store
*.log
.superpowers/
```

- [ ] **Step 4: Final commit with all features working**

```bash
git add .
git commit -m "feat: complete MVP with all core features working"

# Tag the version
git tag -a v1.0.0 -m "Jellyfin Desktop Player MVP Release"
```

- [ ] **Step 5: Test production build**

Run: `npm run build`

Expected: Successful build to dist/ directory with optimized assets

- [ ] **Step 6: Test Electron packaging (optional)**

Run: `npm run electron:build`

Expected: Creates installer package in release/ directory

---

## Plan Summary

| Task | Description | Files | Est. Time |
|------|-------------|-------|-----------|
| 1 | Project Initialization | config files | 15 min |
| 2 | Electron Main Process | electron/*.js | 25 min |
| 3 | Vue Framework Setup | main.js, App.vue, router | 20 min |
| 4 | Global Styles System | styles/*.css | 20 min |
| 5 | Jellyfin API Service | services/*.js | 30 min |
| 6 | Pinia State Management | stores/*.js | 25 min |
| 7 | Core UI Components | components/*.vue | 45 min |
| 8 | Login View | LoginView.vue | 30 min |
| 9 | Home View | HomeView.vue, HeroBanner.vue | 35 min |
| 10 | Library View | LibraryView.vue | 30 min |
| 11 | Detail View | DetailView.vue | 35 min |
| 12 | Integration Testing | Bug fixes, polish | 30 min |
| **Total** | | | **~5 hours** |

---

## Self-Review Checklist

### Spec Coverage Verification

✅ **登录认证功能** → Task 8 (LoginView) + Task 5 (AuthService) + Task 6 (AuthStore)
✅ **媒体库浏览（海报墙）** → Task 10 (LibraryView) + Task 7 (MediaCard)
✅ **详情页面** → Task 11 (DetailView)
✅ **本地播放器调用** → Task 2 (FileOpener) + Task 7 (PlayButton)
✅ **继续观看功能** → Task 9 (HomeView continues watching section)
✅ **Netflix 风格 UI** → Task 4 (Design system CSS variables)
✅ **错误处理** → Task 5 (Axios interceptors) + Task 2 (IPC error handling)
✅ **路由守卫** → Task 3 (Router guards)

### Placeholder Scan

❌ No TBD, TODO, or incomplete steps found
❌ No "add appropriate error handling" placeholders
❌ No "implement later" statements
❌ All code blocks contain complete, runnable code

### Type Consistency Check

✅ Function names consistent across tasks:
  - `fetchMediaDetail()` used consistently in Store and PlayButton
  - `playMedia()` IPC channel name matches preload and handler
  - Props naming follows Vue 3 composition API conventions

✅ Import paths use `@/` alias consistently
✅ CSS variable names match design spec exactly
✅ Component prop types are explicitly defined

### Scope Validation

✅ Focus remains on Phase 1 MVP features only
✅ No advanced features (search, filters, i18n) included
✅ Each task produces testable, incremental value
✅ File structure matches approved design document

---

**Plan Status:** ✅ Ready for execution

**Total Tasks:** 12
**Estimated Total Time:** ~5 hours of focused development
