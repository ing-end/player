# 多Jellyfin媒体库支持设计文档

## 概述
为JPlayer添加对同一服务器、同一用户下多个媒体库的支持，使应用能够动态获取并展示所有可用的媒体库。

## 背景
当前应用侧边栏硬编码了"首页"、"电影"、"剧集"三个导航项，无法支持用户有多个媒体库（如：电影、剧集、音乐、动漫、纪录片等）的情况。

## 解决方案
采用方案A：侧边栏动态库列表 - 登录时获取所有Library Views，在侧边栏"首页"下方动态显示所有媒体库。

## 架构设计

### 1. Sidebar.vue 组件改进
- **当前状态**: 使用硬编码的navItems数组，包含首页、电影、剧集
- **目标状态**: 动态生成导航项，基于从mediaStore获取的libraryViews
- **具体改动**:
  - 引入useMediaStore获取libraryViews数据
  - 将navItems从常量数组改为computed属性
  - 添加图标映射函数getLibraryIcon(collectionType)
  - 新增图标组件：MusicIcon, BookIcon, PhotoIcon, FolderIcon
  - 保留首页固定在顶部
  - 侧边栏nav区域添加overflow-y: auto支持滚动

### 2. LibraryView.vue 组件改进
- **当前状态**: 有tab切换（电影/剧集），使用route.params.type
- **目标状态**: 根据libraryId直接加载对应库，无需tab切换
- **具体改动**:
  - 移除tabs组件和相关逻辑
  - 从route.params获取libraryId（而非type）
  - 页面标题从libraryViews中查找对应库名称
  - 使用libraryId调用fetchLibraryItems
  - 简化onMounted逻辑：直接使用route.params.libraryId

### 3. Media Store 改进
- **当前状态**: 已有fetchLibraryViews方法，但未在登录后自动调用
- **目标状态**: 在登录成功后和从localStorage加载时自动获取libraryViews
- **具体改动**:
  - 在AuthStore的connectAndLogin方法中，登录成功后调用mediaStore.fetchLibraryViews()
  - 在AuthStore的loadFromStorage方法中，加载成功后也调用fetchLibraryViews()
  - 确保libraryViews数据在应用启动和登录时都可用

### 4. 路由配置
- **当前状态**: `/library/:type?` 使用type参数
- **目标状态**: `/library/:libraryId?` 使用libraryId参数
- **具体改动**: 修改router中path参数名

### 5. 图标映射规则
根据Jellyfin库的CollectionType字段映射不同图标：
- `movies` → MovieIcon（电影胶片图标）
- `tvshows` → SeriesIcon（剧集图标）
- `music` → MusicIcon（音符图标）
- `books` → BookIcon（书本图标）
- `photos` → PhotoIcon（图片图标）
- `homevideos` 或 `null` 或其他 → FolderIcon（文件夹图标）

## 数据流
```
用户登录成功 
  → AuthStore.connectAndLogin() 
  → mediaStore.fetchLibraryViews()
  → Jellyfin API: GET /Users/{userId}/Views
  → 返回libraryViews数组
  → MediaStore保存数据
  → Sidebar.vue computed属性响应更新
  → 渲染动态导航菜单

用户点击某个库
  → 导航到 /library/{libraryId}
  → LibraryView.vue 监听route变化
  → 使用libraryId调用 fetchLibraryItems(libraryId)
  → 渲染媒体列表
```

## 边界情况处理
1. **libraryViews为空**: 侧边栏只显示"首页"
2. **获取libraryViews失败**: 侧边栏只显示"首页"，不阻塞应用
3. **libraryId不存在于libraryViews中**: 页面显示"未找到该媒体库"
4. **网络断开**: 显示错误信息和重试按钮
