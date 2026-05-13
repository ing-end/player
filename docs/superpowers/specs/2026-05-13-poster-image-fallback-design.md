# 海报图片Fallback方案设计文档

## 问题描述

部分影片缺少Primary海报图片，导致卡片显示空白。需要实现多级Fallback机制，依次尝试使用其他图片类型，最终回退到默认样式。

## 需求概述

1. **Fallback顺序**：Primary → Backdrop → Thumb → 默认图
2. **默认图样式**：与当前主题匹配的渐变背景 + 电影/剧集图标
3. **实现位置**：API层统一处理（方案B）

## 架构设计

### 数据流

```
MediaCard.vue 
    ↓ 调用 getBestImageUrl(media, maxWidth)
jellyfin-api.js 
    ↓ 检查 media.ImageTags 中的 Primary/Backdrop/Thumb
    ↓ 按优先级返回最优URL 或 null
MediaCard.vue 
    ↓ 如果有URL则显示图片，否则显示默认背景
```

### 图片类型说明

| 类型 | 说明 | 优先级 |
|------|------|--------|
| Primary | 主海报（垂直海报） | 1（最高） |
| Backdrop | 背景图/横幅图 | 2 |
| Thumb | 缩略图 | 3 |
| 默认图 | 渐变背景+图标 | 4（最低） |

## 详细设计

### 1. API层设计

**文件**：`src/services/jellyfin-api.js`

**新增方法**：

```javascript
getBestImageUrl(mediaItem, maxWidth = 300, quality = 90)
```

**方法签名说明**：
- `mediaItem`: Jellyfin媒体对象，包含Id和ImageTags属性
- `maxWidth`: 图片最大宽度（默认300px）
- `quality`: 图片质量（默认90）
- **返回值**：最优可用的图片URL字符串，或null

**实现逻辑**：

1. 检查`mediaItem.Id`是否存在，不存在则返回null
2. 定义优先级数组：`['Primary', 'Backdrop', 'Thumb']`
3. 遍历优先级数组，检查`mediaItem.ImageTags`是否包含该类型
4. 找到第一个存在的类型，调用`getImageUrl()`生成URL并返回
5. 如果都不存在，返回null

**代码结构**：

```javascript
getBestImageUrl(mediaItem, maxWidth = 300, quality = 90) {
  if (!mediaItem?.Id) return null
  
  const imageTypes = ['Primary', 'Backdrop', 'Thumb']
  
  for (const type of imageTypes) {
    if (mediaItem.ImageTags?.[type]) {
      return this.getImageUrl(mediaItem.Id, type, maxWidth, quality)
    }
  }
  
  return null
}
```

**兼容性说明**：
- 保留原有的`getImageUrl()`方法
- 新方法作为更高层的智能封装
- 不影响现有代码

### 2. 组件层设计

**文件**：`src/components/MediaCard.vue`

**变更1：imageUrl computed更新**

```javascript
// 修改前
const imageUrl = computed(() => {
  if (props.media.Id) {
    return jellyfinApi.getImageUrl(props.media.Id, 'Primary', 300)
  }
  return null
})

// 修改后
const imageUrl = computed(() => {
  return jellyfinApi.getBestImageUrl(props.media, 300)
})
```

**变更2：默认背景样式**

当`imageUrl`为null时，`v-if="imageUrl"`不渲染img标签，此时`.card-poster`显示背景样式。

**CSS默认背景**：

```css
.card-poster {
  height: var(--card-height);
  background: linear-gradient(135deg, #e50914 0%, #ff6b35 100%);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

**变更3：类型图标显示**

新增computed用于判断默认图标类型：

```javascript
const iconType = computed(() => {
  const type = props.media.Type
  if (type === 'Movie') return 'movie'
  if (type === 'Series' || type === 'Episode') return 'series'
  return 'default'
})
```

在模板中根据iconType显示不同图标：

```vue
<template>
  <div class="media-card card-hover" @click="$emit('click', media)">
    <div class="card-poster">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        :alt="media.Name"
        loading="lazy"
      />
      
      <!-- 电影图标 -->
      <svg v-else-if="iconType === 'movie'" class="default-icon" viewBox="0 0 24 24" fill="white">
        <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/>
        <line x1="7" y1="2" x2="7" y2="22"/>
        <line x1="17" y1="2" x2="17" y2="22"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
      </svg>
      
      <!-- 剧集图标 -->
      <svg v-else-if="iconType === 'series'" class="default-icon" viewBox="0 0 24 24" fill="white">
        <rect x="2" y="7" width="20" height="15" rx="2" ry="2"/>
        <polyline points="17 2 12 7 7 2"/>
      </svg>
      
      <!-- 通用图标 -->
      <svg v-else class="default-icon" viewBox="0 0 24 24" fill="white">
        <polygon points="5 3 19 12 5 21 5 3"/>
      </svg>

      <div class="play-overlay">
        <div class="play-button" @click.stop="$emit('play', media)">
          <svg viewBox="0 0 24 24" fill="white">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
        </div>
      </div>
    </div>
    
    <!-- card-info 保持不变 -->
  </div>
</template>
```

**图标CSS样式**：

```css
.default-icon {
  width: 72px;
  height: 72px;
  opacity: 0.25;
}
```

### 3. 错误处理

| 场景 | 处理方式 |
|------|---------|
| media.Id不存在 | `getBestImageUrl()`直接返回null |
| media.ImageTags不存在 | 跳过所有类型检查，返回null |
| 图片加载失败（网络问题） | 暂不处理，后续可添加@error降级 |
| 媒体类型未知 | 显示通用播放图标 |

## 文件变更清单

| 文件 | 变更类型 | 变更内容 |
|------|---------|---------|
| `src/services/jellyfin-api.js` | 新增方法 | 添加`getBestImageUrl()`方法 |
| `src/components/MediaCard.vue` | 修改 | 更新`imageUrl` computed、添加默认图标、更新CSS |

## 测试建议

1. **Primary海报存在**：正常显示Primary图片
2. **仅Backdrop存在**：显示Backdrop图片
3. **仅Thumb存在**：显示Thumb图片
4. **所有类型都不存在**：显示默认渐变背景+图标
5. **电影类型**：显示电影胶片图标
6. **剧集类型**：显示电视图标
7. **其他类型**：显示通用播放图标

## 后续优化（可选）

1. 添加图片加载失败（@error）时的降级逻辑
2. 缓存已检测的图片URL避免重复计算
3. 为其他使用海报的组件统一迁移到`getBestImageUrl()`
