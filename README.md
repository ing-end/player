# 🎬 JPlayer

> 一款基于 Electron 和 Vue 3 的 Jellyfin 桌面播放器，提供现代化的媒体浏览和播放体验。

<p>
  <img src="https://img.shields.io/badge/Vue-3.4-4FC08D?logo=vue.js&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/Electron-31-47848F?logo=electron&logoColor=white" alt="Electron">
  <img src="https://img.shields.io/badge/Vite-5.1-646CFF?logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Platform-Windows-0078D6?logo=windows&logoColor=white" alt="Windows">
  <img src="https://img.shields.io/badge/License-MIT-blue" alt="License">
</p>

## ✨ 核心特性

- 🔐 **无缝连接** - 支持 Jellyfin 服务器认证与自动登录
- 🎬 **媒体浏览** - 海报墙、列表视图、继续观看功能
- 🎨 **现代 UI** - 自定义无边框标题栏、流畅动画、响应式设计
- 🔒 **安全可靠** - Context Isolation、安全的认证机制
- 📦 **开箱即用** - 一键构建，支持 Windows 安装包
- ⚡ **高效开发** - 基于 Vite 的快速热更新

## 🚀 快速开始

### 环境要求

- Node.js 18 或更高版本
- Windows 10/11 (x64)

### 安装

```bash
# 1. 克隆项目
git clone https://github.com/your-username/jplayer.git
cd jplayer

# 2. 安装依赖
npm install

# 3. 启动开发模式
npm run dev
```

### 构建生产版本

```bash
npm run electron:build
```

构建完成后，安装包将输出到 `dist/` 目录。

## 🏗️ 项目架构

### 目录结构

```
├── src/
│   ├── main/                 # Electron 主进程
│   │   ├── index.js          # 主进程入口
│   │   ├── ipc-handlers.js   # IPC 通信处理
│   │   └── file-opener.js    # 文件打开器
│   ├── preload/              # 预加载脚本
│   │   └── index.js
│   └── renderer/             # 渲染进程（Vue 应用）
│       ├── components/       # Vue 组件
│       ├── views/            # 页面视图
│       ├── services/         # API 服务
│       ├── stores/           # Pinia 状态管理
│       ├── router/           # 路由配置
│       ├── styles/           # 全局样式
│       └── utils/            # 工具函数
├── public/                   # 静态资源
├── build/                    # 构建资源
├── docs/                     # 项目文档
└── scripts/                  # 辅助脚本
```

### 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Electron 31 + Vue 3 |
| 构建工具 | electron-vite + Vite 5 |
| 状态管理 | Pinia |
| 路由 | Vue Router |
| HTTP 客户端 | Axios |
| 样式 | CSS 变量 + Sass |
| 打包工具 | electron-builder |
| 图像处理 | sharp |

## 🛠️ 开发工具链

本项目使用 [Trae AI](https://trae.ai/) 作为主要开发工具，并结合 **Superpowers** 工作流进行项目规划、设计文档编写和任务管理。

### Trae AI 辅助开发

- 🤖 **智能代码生成** - 根据需求自动生成高质量代码
- 🔍 **敏感信息检查** - 自动扫描代码中的敏感信息
- 📝 **文档生成** - 自动生成项目文档和 README
- 🧪 **代码审查** - AI 辅助的代码质量检查

### Superpowers 工作流

本项目严格遵循 Superpowers 规范，确保开发过程的可追溯性和质量：

- 📋 **Plans** - 实施计划文档位于 `docs/superpowers/plans/`
- 📐 **Specs** - 设计文档位于 `docs/superpowers/specs/`
- ✅ **流程规范** - 所有功能均经过设计评审后再实施

已完成的规划与文档：
- [Jellyfin Desktop Player Plan](docs/superpowers/plans/2026-05-13-jellyfin-desktop-player-plan.md)
- [Custom Titlebar Design](docs/superpowers/specs/2026-05-13-custom-titlebar-design.md)
- [Multi-Library Support](docs/superpowers/designs/2026-05-13-multi-library-support-design.md)
- [Electron Vite Migration](docs/superpowers/plans/2026-05-14-electron-vite-migration-plan.md)

### 推荐 VS Code 扩展

- Vue - Official（Vue 3 语法支持）
- ESLint（代码规范检查）
- Prettier（代码格式化）

## ⚙️ 配置

### 环境变量

创建 `.env` 文件并配置以下变量（可选）：

```env
# Jellyfin 服务器地址
VITE_JELLYFIN_SERVER_URL=http://localhost:8096

# 应用设置
VITE_APP_NAME=JPlayer
VITE_APP_VERSION=1.0.0
```

> 参考 [.env.example](.env.example) 文件获取完整配置示例。

### Electron 镜像配置

项目已配置国内镜像源（`.npmrc`），加速 Electron 及相关二进制文件的下载。

## 📖 使用说明

1. 启动应用后，输入 Jellyfin 服务器地址（如 `http://your-server:8096`）
2. 输入用户名和密码登录
3. 浏览媒体库，点击媒体卡片查看详情
4. 使用侧边栏切换不同的媒体库

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

## 📄 许可证

Copyright © 2026

## 🙏 鸣谢

- [Jellyfin](https://jellyfin.org/) - 开源媒体服务器
- [Electron](https://www.electronjs.org/) - 跨平台桌面应用框架
- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
- [Trae AI](https://trae.ai/) - AI 辅助开发工具
