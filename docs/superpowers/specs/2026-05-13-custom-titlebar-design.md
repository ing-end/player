# 自定义无边框窗口标题栏设计

## 目标

将应用改为无边框窗口，并添加自定义标题栏以匹配应用的暗红/橙配色主题。

## 技术方案

### Electron 配置

**文件：** `electron/main.js`

**修改内容：**
```javascript
frame: false,
titleBarStyle: 'hidden',
```

### TitleBar 组件

**文件：** `src/components/TitleBar.vue`

#### 布局结构

```
┌─────────────────────────────────────────────────────────────┐
│  🎬 JPlayer              [搜索框]          [—] [□] [✕]     │
│  (应用图标+名称)                            (窗口控制按钮)   │
└─────────────────────────────────────────────────────────────┘
```

#### 样式规格

- **高度**：`36px`
- **背景**：`rgba(20, 20, 20, 0.95)`
- **底部边框**：`1px solid rgba(255, 255, 255, 0.08)`
- **定位**：`position: fixed; top: 0; left: 0; right: 0; z-index: 9999`
- **拖拽区域**：整个标题栏使用 `-webkit-app-region: drag`
- **按钮区域**：使用 `-webkit-app-region: no-drag` 确保按钮可点击

#### 窗口控制按钮

| 按钮 | 图标 | 悬停背景 | 悬停颜色 |
|------|------|----------|----------|
| 最小化 | `—` | `rgba(255, 255, 255, 0.1)` | `#ffffff` |
| 最大化 | `□` | `rgba(255, 255, 255, 0.1)` | `#ffffff` |
| 关闭 | `✕` | `#e50914` | `#ffffff` |

#### 功能

通过 `window.electronAPI` 调用 IPC 方法控制窗口：
- `window.electronAPI.minimizeWindow()` - 最小化窗口
- `window.electronAPI.maximizeWindow()` - 最大化/还原窗口
- `window.electronAPI.closeWindow()` - 关闭窗口

### IPC 接口

**文件：** `electron/ipc-handlers.js`

添加以下 IPC 处理：
- `window:minimize` - 最小化主窗口
- `window:maximize` - 最大化/还原主窗口
- `window:close` - 关闭主窗口

### 全局样式调整

**文件：** `src/styles/global.css`

- 给 `body` 添加 `padding-top: 36px` 以补偿标题栏高度
- 确保所有视图内容不会被标题栏遮挡

## 实现步骤

1. 修改 `electron/main.js` - 设置 `frame: false`
2. 修改 `electron/ipc-handlers.js` - 添加窗口控制 IPC
3. 修改 `electron/preload.js` - 暴露窗口控制 API
4. 创建 `src/components/TitleBar.vue` - 标题栏组件
5. 修改 `src/App.vue` - 集成 TitleBar 组件
6. 修改 `src/styles/global.css` - 调整全局布局
