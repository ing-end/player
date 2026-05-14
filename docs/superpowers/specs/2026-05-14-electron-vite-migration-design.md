# electron-vite 迁移设计文档

## 概述

将现有 Jellyfin 桌面播放器项目从手动配置的 Vite + Electron 架构迁移到 electron-vite 构建工具，采用约定式目录结构以获得更好的开发体验和构建优化。

## 迁移目标

1. 采用 electron-vite 约定式目录结构
2. 统一主进程、渲染进程、预加载脚本的构建流程
3. 简化开发服务器启动方式（替代 concurrently）
4. 保持现有功能和代码逻辑不变
5. 优化构建输出结构

## 架构设计

### 目录结构变更

**当前结构：**
```
player/
├── electron/              # Electron 主进程代码
│   ├── main.js
│   ├── preload.js
│   ├── ipc-handlers.js
│   └── file-opener.js
├── src/                   # Vue 渲染进程代码
│   ├── main.js
│   ├── App.vue
│   ├── components/
│   ├── views/
│   ├── stores/
│   ├── services/
│   └── utils/
├── public/                # 静态资源
├── vite.config.js
└── electron-builder.yml
```

**迁移后结构：**
```
player/
├── src/                   # 统一源码目录
│   ├── main/              # Electron 主进程（新增）
│   │   ├── index.js       # 原 electron/main.js
│   │   ├── ipc-handlers.js
│   │   └── file-opener.js
│   ├── preload/           # Electron 预加载脚本（新增）
│   │   └── index.js       # 原 electron/preload.js
│   ├── renderer/          # Vue 渲染进程（原 src/）
│   │   ├── main.js
│   │   ├── App.vue
│   │   ├── components/
│   │   ├── views/
│   │   ├── stores/
│   │   ├── services/
│   │   └── utils/
│   └── styles/
├── public/                # 静态资源（保持不变）
├── electron.vite.config.js  # electron-vite 配置（新增）
├── electron-builder.yml   # 打包配置（更新）
└── package.json           # 依赖和脚本（更新）
```

### 配置文件设计

#### 1. electron.vite.config.js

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

#### 2. package.json scripts 更新

**当前：**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "electron:dev": "concurrently \"vite\" \"wait-on http://localhost:5173 && electron .\"",
    "electron:build": "vite build && electron-builder"
  }
}
```

**迁移后：**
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

#### 3. package.json main 入口更新

**当前：**
```json
{
  "main": "electron/main.js"
}
```

**迁移后：**
```json
{
  "main": "./out/main/index.js"
}
```

### 代码变更

#### 主进程变更（src/main/index.js）

**URL 加载逻辑变更：**

electron-vite 会自动处理开发环境和生产环境的 URL 加载，无需手动判断：

```javascript
// 原代码（需要删除）
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged
if (isDev) {
  mainWindow.loadURL('http://localhost:5173')
} else {
  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

// 新代码（electron-vite 自动处理）
mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL || `file://${path.join(__dirname, '../renderer/index.html')}`)
```

**路径引用变更：**

```javascript
// 原代码
const preload = path.join(__dirname, 'preload.js')

// 新代码
const preload = path.join(__dirname, '../preload/index.js')
```

**图标路径变更：**

```javascript
// 原代码
const iconPath = path.join(__dirname, '..', 'public', 'icon.png')

// 新代码（保持相同，因为 public 在根目录）
const iconPath = path.join(__dirname, '../../public/icon.png')
```

#### 预加载脚本变更（src/preload/index.js）

无需逻辑变更，仅需移动到新目录。

#### 渲染进程变更

所有 Vue 组件和业务逻辑保持不变，仅需：
1. 移动 `src/` 到 `src/renderer/`
2. 如果有引用 `@/` 别名，需更新为 `@renderer/`

### electron-builder.yml 更新

**变更点：**

```yaml
appId: com.jplayer.desktop
productName: JPlayer
copyright: Copyright © 2026

directories:
  output: release
  buildResources: build

files:
  - out/**/*           # 构建输出目录（原 dist/**/*）
  - public/**/*        # 静态资源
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

### 依赖变更

**新增依赖：**
- `electron-vite` (devDependency)

**可移除依赖：**
- `concurrently` (不再需要同时启动多个进程)
- `wait-on` (不再需要等待 Vite 启动)

**保留依赖：**
- `electron` (保持不变)
- `electron-builder` (保持不变)
- `vite` (electron-vite 内部使用)
- `@vitejs/plugin-vue` (保持不变)
- 所有 Vue 相关依赖 (保持不变)

## 数据流

### 开发环境数据流

```
electron-vite dev
  ├── 启动 Vite 开发服务器 (renderer)
  ├── 构建 preload 脚本
  ├── 启动 Electron 主进程 (main)
  └── 主进程加载 renderer URL
```

### 生产构建数据流

```
electron-vite build
  ├── 构建 main 进程代码 → out/main/
  ├── 构建 preload 脚本 → out/preload/
  └── 构建 renderer 前端代码 → out/renderer/

electron-builder
  └── 打包 out/ 目录为可执行文件
```

## 错误处理

1. **路径错误**：迁移后需确保所有 `path.join()` 引用正确指向新目录结构
2. **别名冲突**：确保 `@renderer` 别名不与现有代码冲突
3. **外部依赖**：主进程和预加载脚本需标记 `electron` 为 external
4. **构建顺序**：electron-vite 会自动处理构建顺序，无需额外配置

## 测试策略

迁移完成后需验证：

1. **开发环境**：`npm run dev` 能正常启动应用
2. **生产构建**：`npm run electron:build` 能成功打包
3. **功能完整性**：
   - 登录/登出功能
   - 媒体库加载和显示
   - 视频播放功能
   - 图片加载和回退机制
   - 排序和分页功能
   - 自定义标题栏
   - 无边框窗口

## 风险评估

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| 路径引用错误 | 中 | 仔细检查所有 path.join() 和 import 语句 |
| 构建配置问题 | 中 | 参考 electron-vite 官方文档 |
| 功能回归 | 低 | 保持业务逻辑不变，仅调整目录结构 |
| 依赖兼容性 | 低 | electron-vite 兼容 Vite 5+ 和 Electron 31 |

## 实施阶段

### 阶段 1：安装和配置
- 安装 electron-vite
- 创建 electron.vite.config.js
- 更新 package.json

### 阶段 2：目录重组
- 创建 src/main/、src/preload/、src/renderer/
- 移动文件到新位置
- 更新导入路径

### 阶段 3：代码调整
- 修改主进程 URL 加载逻辑
- 更新路径引用
- 调整 electron-builder 配置

### 阶段 4：验证和测试
- 运行开发环境
- 构建生产版本
- 功能完整性测试
