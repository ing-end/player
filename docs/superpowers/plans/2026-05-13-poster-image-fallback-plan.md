# 海报图片Fallback功能实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为媒体卡片实现多级图片 fallback 机制，当Primary海报缺失时依次尝试Backdrop、Thumb，最终显示默认渐变背景+类型图标

**Architecture:** 在API层新增getBestImageUrl()方法智能选择最优图片URL，MediaCard组件调用该方法并在无图时显示默认图标

**Tech Stack:** Vue 3 Composition API, JavaScript

---

## 文件结构

| 文件 | 操作 | 说明 |
|------|------|------|
| `src/services/jellyfin-api.js` | 修改 | 新增getBestImageUrl()方法 |
| `src/components/MediaCard.vue` | 修改 | 更新imageUrl computed、添加默认图标、更新CSS |

两个文件改动都很小，保持现有结构。

---

### Task 1: API层新增getBestImageUrl()方法

**Files:**
- Modify: `src/services/jellyfin-api.js:104-108`

- [ ] **Step 1: 在getImageUrl()方法之前添加getBestImageUrl()方法**

在`getImageUrl()`方法之前插入新方法：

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

  getImageUrl(itemId, imageType = 'Primary', maxWidth = 300, quality = 90) {
```

- [ ] **Step 2: 提交**

```bash
git add src/services/jellyfin-api.js
git commit -m "feat: 添加getBestImageUrl方法实现图片fallback逻辑"
```

---

### Task 2: MediaCard组件更新图片逻辑和默认图标

**Files:**
- Modify: `src/components/MediaCard.vue` (完整文件重写)

- [ ] **Step 1: 更新完整MediaCard.vue文件**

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

defineEmits(['click', 'play'])

const imageUrl = computed(() => {
  return jellyfinApi.getBestImageUrl(props.media, 300)
})

const iconType = computed(() => {
  const type = props.media.Type
  if (type === 'Movie') return 'movie'
  if (type === 'Series' || type === 'Episode') return 'series'
  return 'default'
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
    const totalSeconds = Math.floor(props.media.RunTimeTicks / 10000000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    if (hours > 0) {
      parts.push(`${hours}h ${minutes}m`)
    } else {
      parts.push(`${minutes}m`)
    }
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
  background: linear-gradient(135deg, #e50914 0%, #ff6b35 100%);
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

.default-icon {
  width: 72px;
  height: 72px;
  opacity: 0.25;
}

.play-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(2px);
  cursor: pointer;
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
  overflow: hidden;
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-primary);
  width: 100%;
}

.card-meta {
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 400;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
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

- [ ] **Step 2: 提交**

```bash
git add src/components/MediaCard.vue
git commit -m "feat: 媒体卡片支持图片fallback和默认图标显示"
```

---

## 自检

**1. 设计文档覆盖检查：**

| 需求 | 对应Task | 状态 |
|------|---------|------|
| API层新增getBestImageUrl方法 | Task 1 | ✅ |
| Fallback顺序: Primary → Backdrop → Thumb | Task 1 Step 1 | ✅ |
| MediaCard更新imageUrl computed | Task 2 Step 1 | ✅ |
| 添加iconType computed | Task 2 Step 1 | ✅ |
| 默认背景渐变样式 | Task 2 Step 1 (CSS) | ✅ |
| 电影图标显示 | Task 2 Step 1 (模板) | ✅ |
| 剧集图标显示 | Task 2 Step 1 (模板) | ✅ |
| 通用图标显示 | Task 2 Step 1 (模板) | ✅ |
| 错误处理: Id不存在返回null | Task 1 Step 1 | ✅ |
| 错误处理: ImageTags不存在 | Task 1 Step 1 | ✅ |
| 兼容性: 保留getImageUrl | Task 1 Step 1 | ✅ |

**2. 类型一致性检查：**
- getBestImageUrl签名: `(mediaItem, maxWidth = 300, quality = 90)` - 统一
- iconType返回值: `'movie' | 'series' | 'default'` - 统一
- CSS类名: `.default-icon` - 统一

**3. 无占位符扫描：** 所有代码已完整提供。

---

计划完成。执行方式选择：

**1. Subagent-Driven（推荐）** - 每个Task独立子agent执行，中间审核，快速迭代

**2. Inline Execution** - 在当前session中直接执行所有Task

选择哪种方式？
