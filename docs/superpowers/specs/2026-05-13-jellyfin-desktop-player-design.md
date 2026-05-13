# Jellyfin Desktop Player - 技术设计文档

**日期：** 2026-05-13
**版本：** 1.0
**状态：** 已批准

---

## 📋 项目概述

### 目标
构建一个基于 Electron 的桌面应用，用于浏览本地/局域网 Jellyfin 服务器的媒体库，并在点击播放时调用系统默认的本地播放器打开媒体文件（通过直接文件路径访问）。

### 核心价值
- **解决痛点：** 避免 Jellyfin 网页端流式播放大文件（10GB+）时的卡顿问题
- **用户体验：** 提供类似 Netflix 的现代化界面，同时保留本地播放器的高性能
- **轻量高效：** 聚焦核心功能，避免过度工程化

### 目标用户
- 在本地或局域网部署 Jellyfin 的用户
- 希望使用本地播放器（如 PotPlayer、VLC、MPC-BE）获得更好播放体验的用户
- 需要桌面端原生体验的影音爱好者

---

## ✅ 需求确认

### 功能范围（精简核心功能）
- ✅ **媒体库浏览** - 电影/剧集列表展示（海报墙风格）
- ✅ **详情页面** - 媒体详细信息查看
- ✅ **本地播放** - 点击播放按钮 → 获取文件路径 → 调用系统默认播放器
- ✅ **继续观看** - 显示观看进度和最近播放记录
- ❌ 不包含：用户管理、转码设置、高级筛选等复杂功能

### 技术选型
| 组件 | 技术方案 | 理由 |
|------|---------|------|
| 桌面框架 | Electron | 跨平台、生态丰富、开发效率高 |
| 前端框架 | Vue 3 + Composition API | 学习曲线平缓、组件化优秀 |
| UI 风格 | Netflix 流媒体风格（暗红主题） | 沉浸感强、专业度高 |
| 构建工具 | Vite | 快速热更新、优化打包 |
| 状态管理 | Pinia | 轻量级、TypeScript 友好 |
| HTTP 客户端 | Axios | 成熟稳定、拦截器支持 |
| 图标库 | Feather Icons (SVG) | 统一风格、清晰易读 |

### 关键约束
1. **播放方式：** 通过 Jellyfin API 获取媒体文件的本地路径（`Path` 字段），然后使用 `shell.openPath()` 打开
2. **部署环境：** 本地/局域网 Jellyfin 服务器（确保应用能访问媒体文件路径）
3. **平台支持：** Windows 10+（优先）、macOS、Linux（后续可扩展）
4. **分辨率要求：** 最小 1280×720

---

## 🏗️ 系统架构

### 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    Electron Main Process                     │
│  ┌──────────────┐  ┌─────────────┐  ┌───────────────────┐   │
│  │ Window Mgmt  │  │ IPC Handler │  │ File Opener       │   │
│  │ (窗口管理)    │  │ (进程通信)   │  │ (shell.openPath) │   │
│  └──────────────┘  └──────┬──────┘  └───────────────────┘   │
└─────────────────────────────┼───────────────────────────────┘
                              │ IPC (ipcMain/ipcRenderer)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Renderer Process (Vue 3)                    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                    Views (页面层)                    │   │
│  │  ┌──────────┐ ┌───────────┐ ┌──────────┐           │   │
│  │  │ HomeView │ │LibraryView│ │DetailView│           │   │
│  │  │  (首页)   │ │ (媒体库)   │ │ (详情页)  │           │   │
│  │  └──────────┘ └───────────┘ └──────────┘           │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │                  Components (组件层)                  │   │
│  │  ┌────────┐ ┌──────────┐ ┌─────────┐ ┌──────────┐  │   │
│  │  │Sidebar │ │MediaCard │ │MediaGrid│ │ProgressBar│  │   │
│  │  └────────┘ └──────────┘ └─────────┘ └──────────┘  │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │                   Services (服务层)                   │   │
│  │  ┌──────────────────┐  ┌────────────────────────┐   │   │
│  │  │ Jellyfin API      │  │ Auth Service           │   │   │
│  │  │ (API 封装)        │  │ (认证管理)              │   │   │
│  │  └──────────────────┘  └────────────────────────┘   │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │                    Stores (状态层)                   │   │
│  │  ┌──────────────┐  ┌─────────────────────────────┐  │   │
│  │  │ Auth Store    │  │ Media Store                 │  │   │
│  │  │ (认证状态)     │  │ (媒体数据 + 缓存)            │  │   │
│  │  └──────────────┘  └─────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  Jellyfin Server │
                    │   (REST API)     │
                    └─────────────────┘
```

### 进程通信流程

```
用户点击"播放"按钮
       ↓
DetailView.vue 触发 playMedia(id)
       ↓
mediaStore.dispatch('getMediaPath', id)
       ↓
jellyfin-api.js: GET /Items/{id}
       ↓
返回 { Path: "\\NAS\media\movie.mkv", ... }
       ↓
通过 ipcRenderer.invoke('media:play', path)
       ↓
[IPC] electron/main process 接收
       ↓
file-opener.js: shell.openPath(path)
       ↓
系统默认播放器打开文件 ✅
```

---

## 📁 项目结构

```
jellyfin-player/
├── electron/                          # Electron 主进程代码
│   ├── main.js                       # 应用入口，窗口创建与管理
│   ├── preload.js                    # preload 脚本（安全桥接）
│   ├── ipc-handlers.js               # IPC 事件处理器注册
│   └── file-opener.js                # 文件打开逻辑封装
│
├── src/                              # Vue 3 渲染进程代码
│   ├── main.js                       # Vue 应用入口
│   ├── App.vue                       # 根组件（路由容器）
│   │
│   ├── views/                        # 页面组件
│   │   ├── HomeView.vue              # 首页（Hero + 继续观看 + 最近添加）
│   │   ├── LibraryView.vue           # 媒体库浏览（电影/剧集列表）
│   │   ├── DetailView.vue            # 媒体详情页 + 播放按钮
│   │   └── LoginView.vue             # 登录页（服务器地址 + 凭据）
│   │
│   ├── components/                   # 可复用组件
│   │   ├── Sidebar.vue               # 侧边导航栏
│   │   ├── HeroBanner.vue            # 首页 Hero 横幅
│   │   ├── MediaCard.vue             # 单个媒体卡片
│   │   ├── MediaGrid.vue             # 海报墙网格容器
│   │   ├── ContentRow.vue            # 内容行（标题 + 横向滚动）
│   │   ├── ProgressBar.vue           # 观看进度条
│   │   └── PlayButton.vue            # 播放按钮组件
│   │
│   ├── services/                     # 业务服务层
│   │   ├── jellyfin-api.js           # Jellyfin REST API 完整封装
│   │   └── auth-service.js           # 认证与 token 管理
│   │
│   ├── stores/                       # Pinia 状态管理
│   │   ├── auth-store.js             # 认证状态（token、用户信息）
│   │   └── media-store.js            # 媒体数据状态（列表、详情、缓存）
│   │
│   ├── router/                       # Vue Router 配置
│   │   └── index.js                  # 路由定义与守卫
│   │
│   ├── styles/                       # 全局样式
│   │   ├── variables.css             # CSS 变量（颜色、间距等）
│   │   ├── global.css                # 全局样式重置
│   │   └── animations.css            # 动画定义
│   │
│   └── utils/                        # 工具函数
│       ├── formatters.js             # 格式化函数（时长、日期等）
│       └── validators.js             # 输入验证
│
├── public/                           # 静态资源
│   └── icons/                        # 应用图标
│
├── index.html                        # HTML 入口
├── package.json                      # 项目依赖配置
├── vite.config.js                    # Vite 构建配置
├── electron-builder.yml              # Electron 打包配置
└── .env.example                      # 环境变量示例
```

---

## 🎨 界面设计规范

### 设计语言：Netflix 流媒体风格

#### 配色方案

```css
/* 主色调 */
--color-primary: #e50914;          /* Netflix 红 - 强调色 */
--color-primary-hover: #f40612;    /* 悬停态红色 */

/* 背景色 */
--bg-primary: #141414;             /* 主背景 - 深黑 */
--bg-secondary: #181818;           /* 卡片背景 */
--bg-sidebar: #000000;             /* 侧边栏背景 */
--bg-hover: rgba(255,255,255,0.1); /* 悬停背景 */

/* 文字色 */
--text-primary: #ffffff;           /* 主文字 - 白色 */
--text-secondary: #b3b3b3;         /* 次要文字 - 浅灰 */
--text-muted: #808080;             /* 弱化文字 - 中灰 */
--text-disabled: #666666;          /* 禁用文字 - 深灰 */

/* 边框与分割线 */
--border-color: rgba(255,255,255,0.1);
--divider-color: rgba(255,255,255,0.08);

/* 功能色 */
--success: #46d369;                /* HD 标签绿 */
--warning: #f5af19;                /* 警告黄 */
--error: #e50914;                  /* 错误红 */
```

#### 字体规范

```css
/* 字体栈 */
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto',
             'Helvetica Neue', 'Helvetica', 'Arial', sans-serif;

/* 字号层级 */
--font-size-hero: 52px;            /* Hero 标题 */
--font-size-h1: 36px;              /* 页面标题 */
--font-size-h2: 22px;              /* 区块标题 */
--font-size-body: 15px;            /* 正文 */
--font-size-small: 13px;           /* 辅助文字 */
--font-size-caption: 12px;         /* 标注文字 */

/* 字重 */
--font-weight-normal: 400;
--font-weight-medium: 500;
--font-weight-semibold: 600;
--font-weight-bold: 700;

/* 行高 */
--line-height-tight: 1.1;
--line-height-normal: 1.6;
--line-height-relaxed: 1.8;
```

#### 间距系统

```css
/* 基础单位：4px */
--space-xs: 4px;
--space-sm: 8px;
--space-md: 16px;
--space-lg: 24px;
--space-xl: 32px;
--space-2xl: 48px;
--space-3xl: 60px;                 /* 主内容区左右 padding */

/* 圆角 */
--radius-sm: 4px;
--radius-md: 6px;
--radius-lg: 8px;
--radius-full: 50%;
```

#### 动效规范

```css
/* 过渡时间 */
--transition-fast: 0.2s ease;
--transition-normal: 0.3s ease;
--transition-slow: 0.35s cubic-bezier(0.4, 0, 0.2, 1);

/* 卡片悬停效果 */
.card:hover {
  transform: scale(1.07) translateY(-8px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.9),
              0 0 0 2px rgba(229, 9, 20, 0.3);
}

/* 按钮悬停效果 */
.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(229, 9, 20, 0.5);
}
```

---

## 📄 页面设计详解

### 1. 登录页 (LoginView)

**布局：**
- 居中卡片式布局
- 背景：深色渐变 + 微弱动效

**表单字段：**
1. **Jellyfin 服务器地址** (必填)
   - 示例：`http://192.168.1.100:8096`
   - 支持 HTTP/HTTPS
2. **用户名** (必填)
3. **密码** (必填，可切换显示/隐藏)

**交互逻辑：**
- 输入验证（格式检查）
- 点击"连接"→ 调用 Jellyfin 认证 API
- 成功后保存 token 到 localStorage + Pinia store
- 跳转到首页

**错误处理：**
- 连接超时提示
- 认证失败提示
- 网络错误提示

---

### 2. 首页 (HomeView)

**布局结构：**
```
┌─────────────────────────────────────────────┐
│  [Hero Banner - 编辑推荐/最新热门]          │  ← 500px 高度
│  - 大标题、简介、元数据、播放按钮            │
│  - 渐变背景 + 左侧遮罩                      │
├─────────────────────────────────────────────┤
│  ▶ 继续观看                    [查看全部 →] │  ← ContentRow
│  [Card] [Card] [Card] ... (横向滚动)        │
├─────────────────────────────────────────────┤
│  ✨ 最近添加                    [查看全部 →] │  ← ContentRow
│  [Card] [Card] [Card] [Card] [Card] ...     │
├─────────────────────────────────────────────┤
│  🔥 热门电影                    [查看全部 →] │  ← ContentRow
│  [Card] [Card] [Card] ...                    │
└─────────────────────────────────────────────┘
```

**Hero Banner 组件：**
- 高度：500px
- 背景：渐变色 + 可选的封面图
- 内容：
  - 编辑推荐标签（可选）
  - 标题（中英文）
  - 元数据行：年份 · 分级 · 时长 · HD标签
  - 简介（最多 3 行截断）
  - 操作按钮：[▶ 播放] [ℹ 更多信息]

**ContentRow 组件：**
- 标题行：图标 + 标题 + "查看全部"链接
- 横向滚动的卡片列表
- 支持不同类型的数据源

**MediaCard 组件：**
- 尺寸：210×315px（海报比例 ~2:3）
- 结构：
  - 海报区域（渐变背景占位符 / 实际图片）
  - 悬停时显示播放按钮叠加层
  - 信息区：标题 + 元数据
  - 进度条（仅"继续观看"类型）

---

### 3. 媒体库页 (LibraryView)

**布局结构：**
```
┌─────────────────────────────────────────────┐
│  电影                          [筛选 ▾]     │  ← 页面标题 + 工具栏
├─────────────────────────────────────────────┤
│  [Card] [Card] [Card] [Card] [Card]        │  ← 网格布局
│  [Card] [Card] [Card] [Card] [Card]        │
│  [Card] [Card] [Card] [Card] [Card]        │
│  ...                                       │
└─────────────────────────────────────────────┘
```

**功能特性：**
- **Tab 切换：** 电影 / 剧集
- **排序选项：** 最新添加、评分最高、发布年份、名称 A-Z
- **筛选器（Phase 2）：** 类型、年份范围、评分
- **网格布局：**
  - 响应式列数（根据窗口宽度自动调整）
  - 最小列宽：210px
  - Gap：14px
- **无限滚动 / 分页加载**

---

### 4. 详情页 (DetailView)

**布局结构：**
```
┌─────────────────────────────────────────────┐
│  [返回按钮]                                 │
├─────────────────────────────────────────────┤
│  ┌────────┐  标题：沙丘2                    │
│  │        │  2024 · PG-13 · 2h46m · HD      │
│  │ 封面图  │  评分：⭐ 8.4/10                │
│  │        │                                 │
│  └────────┘  详细简介...                     │
│                                              │
│              [▶ 播放]  [⭐ 收藏]             │
├─────────────────────────────────────────────┤
│  📝 剧情简介                                │
│  完整的剧情描述文本...                       │
├─────────────────────────────────────────────┤
│  👥 演员                                    │
│  [演员头像+姓名] [...]                      │
└─────────────────────────────────────────────┘
```

**关键元素：**
1. **封面图 + 基本信息**
2. **播放按钮（主操作）**
   - 点击触发：获取路径 → 打开本地播放器
3. **收藏按钮（辅助操作）**
4. **完整剧情简介**
5. **演员列表**（可选，Phase 1 可简化）

**特殊处理（剧集）：**
- 显示季数/集数选择器
- 显示剧集列表（缩略图 + 标题 + 时长）
- 每集都有独立的播放按钮

---

## 🔧 核心技术实现

### 1. Jellyfin API 集成

**认证流程：**

```javascript
// services/auth-service.js
import axios from 'axios'

class AuthService {
  constructor() {
    this.baseURL = ''
    this.token = ''
    this.userId = ''
  }

  // 步骤1：连接服务器
  async connect(serverUrl) {
    const response = await axios.get(`${serverUrl}/System/Info/Public`)
    return response.data // 服务器信息
  }

  // 步骤2：用户名密码认证
  async login(username, password) {
    const response = await axios.post(`${this.baseURL}/Users/AuthenticateByName`, {
      Username: username,
      Pw: password
    })
    const { User, AccessToken } = response.data
    this.token = AccessToken
    this.userId = User.Id
    return User
  }

  // 获取带认证的 axios 实例
  getAPIClient() {
    return axios.create({
      baseURL: this.baseURL,
      headers: {
        'X-Emby-Token': this.token
      }
    })
  }
}
```

**媒体 API 封装：**

```javascript
// services/jellyfin-api.js
class JellyfinAPI {
  constructor(authService) {
    this.client = authService.getAPIClient()
    this.userId = authService.userId
  }

  // 获取媒体库视图列表（电影/剧集等分类）
  async getLibraryViews() {
    const response = await this.client.get('/Users/{userId}/Views')
    return response.data.Items
  }

  // 获取媒体项目列表
  async getItems(parentId, options = {}) {
    const params = {
      parentId,
      sortBy: 'SortName',
      sortOrder: 'Ascending',
      includeItemTypes: ['Movie', 'Series'],
      fields: 'Overview,Genres,CommunityRating,DateCreated,MediaStreams',
      ...options
    }
    const response = await this.client.get('/Items', { params })
    return {
      items: response.data.Items,
      totalRecordCount: response.data.TotalRecordCount
    }
  }

  // 获取单个媒体详情（包含文件路径！）
  async getItem(itemId) {
    const response = await this.client.get(`/Items/${itemId}`, {
      params: {
        fields: 'Overview,Genres,CommunityRating,DateCreated,MediaStreams,Path'
      }
    })
    return response.data
    // 返回示例：
    // {
    //   Id: "abc123",
    //   Name: "星际穿越",
    //   Type: "Movie",
    //   Path: "\\\\NAS\\media\\movies\\Interstellar(2014)\\interstellar.mkv",
    //   Overview: "未来的地球...",
    //   CommunityRating: 8.7,
    //   PremiereDate: "2014-11-07",
    //   RunTimeTicks: 16900000000, // 约 169 分钟
    //   Genres: ["科幻", "冒险", "剧情"],
    //   MediaStreams: [...]
    // }
  }

  // 获取"继续观看"列表
  async getContinueWatching(limit = 10) {
    const response = await this.client.get('/Users/{userId}/Items/Resume', {
      params: {
        limit,
        fields: 'Overview,UserData',
        MediaTypes: 'Video'
      }
    })
    return response.data.Items
  }

  // 获取"最近添加"列表
  async getLatest(parentId, limit = 20) {
    const response = await this.client.get '/Users/{userId}/Items/Latest', {
      params: {
        parentId,
        limit,
        fields: 'Overview,CommunityRating'
      }
    })
    return response.data
  }

  // 搜索媒体
  async search(query, limit = 20) {
    const response = await this.client.get('/Search/Hints', {
      params: {
        searchTerm: query,
        limit,
        IncludeItemTypes: 'Movie,Series'
      }
    })
    return response.data.SearchHints
  }
}
```

### 2. 本地播放器调用（Electron Main Process）

```javascript
// electron/file-opener.js
const { shell } = require('electron')
const path = require('path')

class FileOpener {
  /**
   * 使用系统默认应用打开文件
   * @param {string} filePath - 文件路径（本地或网络路径）
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  static async openInDefaultPlayer(filePath) {
    try {
      if (!filePath) {
        throw new Error('文件路径为空')
      }

      console.log(`[FileOpener] 正在打开: ${filePath}`)

      // 使用 shell.openPath 调用系统默认应用
      // Windows: 会打开关联的默认播放器（如 PotPlayer、VLC）
      // macOS: 会打开 Launch Services 关联的应用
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

  /**
   * 检查文件/路径是否存在且可访问
   * @param {string} filePath
   * @returns {Promise<boolean>}
   */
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

### 3. IPC 通信桥梁

```javascript
// electron/ipc-handlers.js
const { ipcMain } = require('electron')
const FileOpener = require('./file-opener')

function registerIpcHandlers(mainWindow) {
  // 处理播放请求
  ipcMain.handle('media:play', async (event, filePath) => {
    console.log('[IPC] 收到播放请求:', filePath)

    // 先检查路径是否可访问
    const accessible = await FileOpener.checkPathAccessible(filePath)
    if (!accessible) {
      return {
        success: false,
        error: '无法访问该文件路径，请检查网络连接或权限设置'
      }
    }

    // 调用播放器
    return await FileOpener.openInDefaultPlayer(filePath)
  })

  // 处理路径检查请求
  ipcMain.handle('media:checkPath', async (event, filePath) => {
    return await FileOpener.checkPathAccessible(filePath)
  })

  console.log('[IPC] ✅ 所有处理器已注册')
}

module.exports = registerIpcHandlers
```

**Preload 安全桥接：**

```javascript
// electron/preload.js
const { contextBridge, ipcRenderer } = require('contextBridge')

// 向渲染进程暴露安全的 API
contextBridge.exposeInMainWorld('electronAPI', {
  // 播放媒体文件
  playMedia: (filePath) => ipcRenderer.invoke('media:play', filePath),

  // 检查路径是否可访问
  checkPathAccess: (filePath) => ipcRenderer.invoke('media:checkPath', filePath),

  // 平台信息
  platform: process.platform
})
```

### 4. Vue 组件实现示例

**PlayButton 组件：**

```vue
<!-- components/PlayButton.vue -->
<template>
  <button class="btn btn-primary" @click="handlePlay" :disabled="loading">
    <svg v-if="!loading" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
    <svg v-else class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="10" stroke-width="2"/>
    </svg>
    {{ loading ? '正在打开...' : '播放' }}
  </button>
</template>

<script setup>
import { ref } from 'vue'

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
    // 1. 从 store 获取媒体详情（包含文件路径）
    const mediaStore = useMediaStore()
    const media = await mediaStore.fetchMediaDetail(props.mediaId)

    if (!media.Path) {
      throw new Error('未找到媒体文件路径')
    }

    console.log(`[PlayButton] 正在播放: ${props.mediaTitle}`)
    console.log(`[PlayButton] 文件路径: ${media.Path}`)

    // 2. 通过 IPC 调用主进程打开文件
    const result = await window.electronAPI.playMedia(media.Path)

    if (result.success) {
      emit('play-success', media)
    } else {
      throw new Error(result.error || '打开失败')
    }

  } catch (error) {
    console.error('[PlayButton] 播放失败:', error)
    emit('play-error', error.message)

    // 显示错误提示（可以使用 toast 或 alert）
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
  border-radius: 4px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  transition: all 0.25s ease;
  box-shadow: 0 4px 14px rgba(229, 9, 20, 0.4);
}

.btn-primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(229, 9, 20, 0.5);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.btn-primary svg {
  width: 18px;
  height: 18px;
}
</style>
```

---

## 💾 数据流与状态管理

### Pinia Store 设计

**Auth Store（认证状态）：**

```javascript
// stores/auth-store.js
import { defineStore } from 'pinia'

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
    setCredentials(serverUrl, username, userId, token) {
      this.serverUrl = serverUrl
      this.username = username
      this.userId = userId
      this.accessToken = token
      this.isAuthenticated = true

      // 持久化到 localStorage
      localStorage.setItem('jellyfin_auth', JSON.stringify({
        serverUrl, username, userId, token
      }))
    },

    loadFromStorage() {
      const saved = localStorage.getItem('jellyfin_auth')
      if (saved) {
        const data = JSON.parse(saved)
        Object.assign(this.$state, data)
        this.isAuthenticated = true
      }
    },

    logout() {
      this.$reset()
      localStorage.removeItem('jellyfin_auth')
    }
  }
})
```

**Media Store（媒体数据）：**

```javascript
// stores/media-store.js
import { defineStore } from 'pinia'

export const useMediaStore = defineStore('media', {
  state: () => ({
    // 首页数据
    continueWatching: [],
    latestAdded: [],

    // 媒体库数据
    libraryItems: [],
    currentItemType: 'Movie', // Movie | Series

    // 详情数据
    currentMedia: null,

    // 加载状态
    loading: false,
    error: null
  }),

  actions: {
    async fetchHomeData() {
      this.loading = true
      try {
        const api = createJellyfinAPIClient()
        const [continueWatching, latestAdded] = await Promise.all([
          api.getContinueWatching(),
          api.getLatest()
        ])
        this.continueWatching = continueWatching
        this.latestAdded = latestAdded
      } catch (error) {
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    async fetchLibraryItems(parentId, options = {}) {
      this.loading = true
      try {
        const api = createJellyfinAPIClient()
        const result = await api.getItems(parentId, {
          includeItemTypes: [this.currentItemType],
          ...options
        })
        this.libraryItems = result.items
        return result
      } catch (error) {
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    async fetchMediaDetail(itemId) {
      this.loading = true
      try {
        const api = createJellyfinAPIClient()
        this.currentMedia = await api.getItem(itemId)
        return this.currentMedia
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    }
  }
})
```

---

## ⚡ 性能优化策略

### 1. 图片加载优化

**策略：** 使用 Jellyfin 的图片 API + 懒加载

```javascript
// 生成图片 URL
function getImageUrl(itemId, imageType = 'Primary', maxWidth = 300) {
  const baseURL = authStore.serverUrl
  const token = authStore.accessToken
  return `${baseURL}/Items/${itemId}/Images/${imageType}?maxWidth=${maxWidth}&quality=90&tag=${token}`
}
```

**实现方式：**
- 使用 `Intersection Observer` API 实现懒加载
- 优先加载低质量缩略图，进入视口后再加载高质量图片
- 使用 CSS `background-color` 占位，防止布局抖动

### 2. 虚拟滚动（大列表）

**场景：** 媒体库页面可能有数百个媒体项

**方案：** 使用 `vue-virtual-scroller` 库

```vue
<template>
  <RecycleScroller
    :items="libraryItems"
    :item-size="400"
    key-field="Id"
    v-slot="{ item }"
  >
    <MediaCard :media="item" />
  </RecycleScroller>
</template>
```

**效果：**
- 只渲染可见区域的 DOM 节点
- 内存占用降低 80%+
- 滚动流畅度显著提升

### 3. API 请求缓存

**策略：** 多级缓存

```javascript
// Level 1: 内存缓存（Pinia state）
// Level 2: sessionStorage（会话级别持久化）

function getCacheKey(api, params) {
  return `${api}:${JSON.stringify(params)}`}
}

async function cachedFetch(apiCall, cacheKey, ttl = 5 * 60 * 1000) {
  // 检查内存缓存
  const memCache = memoryCache.get(cacheKey)
  if (memCache && Date.now() - memCache.timestamp < ttl) {
    return memCache.data
  }

  // 检查 session 缓存
  const sessionData = sessionStorage.getItem(cacheKey)
  if (sessionData) {
    const parsed = JSON.parse(sessionData)
    if (Date.now() - parsed.timestamp < ttl) {
      memoryCache.set(cacheKey, parsed)
      return parsed.data
    }
  }

  // 发起实际请求
  const data = await apiCall()

  // 写入缓存
  const cacheEntry = { data, timestamp: Date.now() }
  memoryCache.set(cacheKey, cacheEntry)
  sessionStorage.setItem(cacheKey, JSON.stringify(cacheEntry))

  return data
}
```

### 4. Electron 性能优化

**配置优化（package.json）：**

```json
{
  "main": "electron/main.js",
  "config": {
    "electron": {
      "properties": {
        "appBackgroundThrottling": false,
        "enableBlinkFeatures": "CSSColorSchemeUARendering"
      }
    }
  }
}
```

**main.js 优化：**

```javascript
const { app, BrowserWindow } = require('electron')

app.commandLine.appendSwitch('disable-gpu-vsync')
app.commandLine.appendSwitch('disable-gpu-sandbox')

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1280,
    minHeight: 720,
    frame: true,
    titleBarStyle: 'default',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      // 性能相关
      backgroundThrottling: false,
      spellcheck: false
    }
  })
}
```

---

## 🛡️ 错误处理机制

### 错误分类与处理策略

| 错误类型 | 场景 | 处理方式 |
|---------|------|---------|
| **网络错误** | 无法连接 Jellyfin 服务器 | 显示重试按钮 + 离线模式提示 |
| **认证错误** | Token 过期/无效 | 自动跳转登录页，清除旧凭据 |
| **404 错误** | 媒体已被删除 | 显示"内容不可用"，从列表移除 |
| **路径错误** | 文件路径不存在或无权限 | 提示用户检查服务器配置/网络共享 |
| **播放器错误** | 无默认播放器或打开失败 | 引导用户安装播放器或手动选择 |

### 全局错误拦截器（Axios）

```javascript
// services/jellyfin-api.js
const apiClient = axios.create({ baseURL, headers })

apiClient.interceptors.request.use(config => {
  // 添加 token
  config.headers['X-Emby-Token'] = authStore.accessToken
  return config
})

apiClient.interceptors.response.use(
  response => response.data,

  async error => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      // Token 过期，尝试刷新
      originalRequest._retry = true
      await authStore.refreshToken()
      originalRequest.headers['X-Emby-Token'] = authStore.accessToken
      return apiClient(originalRequest)
    }

    if (error.response?.status === 404) {
      throw new Error('请求的资源不存在')
    }

    if (!error.response) {
      throw new Error('网络连接失败，请检查服务器地址')
    }

    return Promise.reject(error)
  }
)
```

### 用户友好的错误提示

```vue
<!-- components/ErrorBoundary.vue -->
<template>
  <div v-if="error" class="error-container">
    <div class="error-icon">⚠️</div>
    <h3>{{ error.title || '出错了' }}</h3>
    <p>{{ error.message }}</p>
    <button v-if="error.retryable" @click="$emit('retry')">
      重试
    </button>
  </div>
</template>
```

---

## 🔐 安全性考虑

### 1. Context Isolation（上下文隔离）
- ✅ 启用 `contextIsolation: true`
- ✅ 禁用 `nodeIntegration`
- ✅ 通过 `preload.js` 暴露有限的 API

### 2. Token 存储
- ✅ Token 保存在 localStorage（非 cookie，防 CSRF）
- ✅ 敏感操作需要重新验证（可选 Phase 2）
- ⚠️ 注意：localStorage 在 Electron 中安全性可接受

### 3. IPC 通信安全
- ✅ 只暴露必要的 API 给渲染进程
- ✅ 主进程进行所有文件系统操作
- ✅ 路径校验（防止路径遍历攻击）

```javascript
// electron/file-opener.js - 路径安全校验
const VALID_PROTOCOLS = ['file:', '', '\\'] // 允许的协议
const BLOCKED_PATTERNS = /\.\./ // 阻止路径遍历

function validatePath(filePath) {
  if (BLOCKED_PATTERLS.test(filePath)) {
    throw new Error('非法路径格式')
  }
  return true
}
```

---

## 📦 打包与分发

### Electron Builder 配置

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
  icon: build/icon.ico
  requestedExecutionLevel: asInvoker

nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  installerIcon: build/icon.ico
  uninstallerIcon: build/icon.ico
  createDesktopShortcut: true

mac:
  target:
    - target: dmg
      arch:
        - x64
        - arm64
  icon: build/icon.icns
  category: public.app-category.video

linux:
  target:
    - target: AppImage
      arch:
        - x64
  icon: build/icons
  category: AudioVideo

publish:
  provider: generic
  url: https://releases.example.com/
```

### 包体积优化

| 优化措施 | 预期效果 |
|---------|---------|
| Vite 代码分割 | 减少 30-40% 初始加载体积 |
| Tree-shaking | 移除未使用的代码 |
| 图片压缩（WebP/AVIF） | 图片体积减少 50-70% |
| electron-builder asar | 打包成单一文件 |
| 禁用不必要的 Electron 模块 | 减少约 20MB |

**目标包体积：**
- Windows: ~100-130 MB
- macOS: ~120-150 MB
- Linux: ~110-140 MB

---

## 🗺️ 开发路线图

### Phase 1：MVP（最小可行产品）✅ 当前阶段

**目标：** 实现核心浏览 + 播放功能

**功能清单：**
- [x] 登录认证（服务器地址 + 用户名密码）
- [x] 首页（Hero Banner + 继续观看 + 最近添加）
- [x] 媒体库浏览（电影/剧集列表）
- [x] 详情页（信息展示 + 播放按钮）
- [x] 本地播放器调用（通过文件路径）
- [x] 基本错误处理
- [x] Netflix 风格 UI 实现

**预计工作量：** 2-3 周（1 名开发者）

---

### Phase 2：增强功能

**目标：** 提升用户体验和功能性

**功能清单：**
- [ ] 搜索功能（全局搜索）
- [ ] 筛选器（类型、年份、评分）
- [ ] 收藏夹功能（同步到 Jellyfin）
- [ ] 播放进度同步（记录到 Jellyfin）
- [ ] 深色/浅色主题切换
- [ ] 键盘快捷键支持
- [ ] 系统托盘集成
- [ ] 多语言支持（i18n）

**预计工作量：** 2-3 周

---

### Phase 3：高级特性

**目标：** 专业级功能完善

**功能清单：**
- [ ] 离线模式（缓存元数据）
- [ ] 自定义播放器选择
- [ ] 字幕下载与匹配
- [ ] 批量操作（批量标记已看等）
- [ ] 统计数据可视化
- [ ] 插件系统（可选）
- [ ] 移动端适配（可选）

**预计工作量：** 4-6 周

---

## ✅ 验收标准

### 功能验收

1. **登录功能**
   - 能成功连接本地/局域网 Jellyfin 服务器
   - 认证成功后正确跳转到首页
   - 错误情况有明确提示

2. **媒体浏览**
   - 首页正确显示"继续观看"、"最近添加"等内容
   - 媒体库能正确加载并展示电影/剧集列表
   - 卡片悬停有正确的视觉反馈

3. **播放功能**
   - 点击播放按钮后，系统能正确调用默认播放器
   - 播放器打开的是正确的媒体文件路径
   - 路径不存在时有明确的错误提示

4. **UI/UX**
   - 界面符合 Netflix 流媒体风格规范
   - 响应式布局适配不同窗口大小
   - 动效流畅，无明显卡顿

### 性能验收

- 首屏加载时间 < 2 秒（局域网环境）
- 页面切换响应时间 < 300ms
- 滚动帧率 ≥ 55 FPS（60fps 标准）
- 内存占用 < 300MB（空闲状态）

### 兼容性验收

- Windows 10/11 64-bit
- 最小分辨率 1280×720
- Jellyfin Server 10.8.x+

---

## 📚 参考资料

### 技术文档
- [Electron 官方文档](https://www.electronjs.org/docs)
- [Vue 3 官方文档](https://cn.vuejs.org/)
- [Pinia 状态管理](https://pinia.vuejs.org/)
- [Vite 构建工具](https://vitejs.dev/)
- [Jellyfin API 文档](https://docs.jellyfin.org/)

### UI 参考
- [Netflix 设计系统](https://netflix.design/)
- [Feather Icons](https://feathericons.com/)

### 相关项目
- [Jellyfin Web](https://github.com/jellyfin/jellyfin-web) - 官方 Web 客户端
- [Jellyfin MPV Shim](https://github.com/jellyfin/jellyfin-mpv-shim) - 外部播放器参考

---

## 📝 附录

### A. 环境变量模板 (.env.example)

```env
# Jellyfin Server Configuration
VITE_JELLYFIN_SERVER_URL=http://localhost:8096
VITE_JELLYFIN_USERNAME=admin
VITE_JELLYFIN_PASSWORD=

# Application Settings
VITE_APP_NAME=JPlayer
VITE_APP_VERSION=1.0.0

# Development
VITE_DEV_MODE=true
VITE_DEBUG_LOGGING=false
```

### B. Git Hooks（推荐）

```bash
#!/bin/sh
# .husky/pre-commit

# 运行 lint 检查
npm run lint

# 运行类型检查
npm run typecheck
```

### C. 依赖清单（核心）

```json
{
  "dependencies": {
    "vue": "^3.4.x",
    "vue-router": "^4.3.x",
    "pinia": "^2.1.x",
    "axios": "^1.7.x"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.x",
    "vite": "^5.4.x",
    "electron": "^31.x",
    "electron-builder": "^24.13.x",
    "sass": "^1.77.x"
  }
}
```

---

**文档版本历史：**
- v1.0 (2026-05-13): 初始版本，完成需求分析与架构设计

**审批状态：** ✅ 已由用户批准
