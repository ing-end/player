# 海报图片Fallback功能修复总结

## 问题描述

用户报告即使某些影片有缩略图，但仍显示默认图标。经过调试发现，这是因为Jellyfin API请求中没有包含`ImageTags`字段，导致客户端无法获取图片信息。

## 解决方案

### 1. 修复API请求字段
在`jellyfin-api.js`中，为所有获取媒体项目的API请求添加了`ImageTags`字段：
- `getItems()` - 获取媒体库列表
- `getContinueWatching()` - 获取继续观看列表
- `getLatest()` - 获取最新媒体
- `getItem()` - 获取单个项目详情

### 2. 增强图片Fallback机制
扩展了`getBestImageUrl()`方法，支持更多图片类型：
- Primary (主海报)
- Art (艺术图)
- Backdrop (背景图)
- Banner (横幅)
- Logo (标志)
- Thumb (缩略图)
- Disc (光盘图)

### 3. 更新组件实现
- **MediaCard.vue**: 使用`getBestImageUrl()`获取最佳图片，若无图片则显示默认图标
- **DetailView.vue**: 同样使用`getBestImageUrl()`，并实现了默认图标显示

### 4. 默认图标设计
根据不同媒体类型显示不同图标：
- 电影: 电影胶片图标
- 剧集: 电视图标
- 其他: 播放图标
- 背景: 暗红/橙色渐变

## 技术细节

### 修复过程
1. 初步实现只支持Primary/Backdrop/Thumb
2. 添加调试日志发现API未返回ImageTags
3. 补充API请求字段
4. 扩展支持更多图片类型
5. 移除调试日志，优化生产代码

### 代码变更
- `src/services/jellyfin-api.js`: 添加`getBestImageUrl()`方法和字段请求
- `src/components/MediaCard.vue`: 使用fallback机制和默认图标
- `src/views/DetailView.vue`: 同样实现fallback机制

## 结果

- 有图片的媒体项能够正确显示各种类型的图片
- 没有图片的媒体项显示美观的默认图标
- 提高了用户体验，不再有空白卡片
- 代码更加健壮，能够处理各种图片缺失情况