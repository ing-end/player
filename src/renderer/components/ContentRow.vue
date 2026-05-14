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
        @play="handlePlay(item)"
      />
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useMediaStore } from '@renderer/stores/media-store'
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
const mediaStore = useMediaStore()

function handleClick(item) {
  router.push({ name: 'Detail', params: { id: item.Id } })
}

async function handlePlay(item) {
  console.log('[ContentRow] 点击播放:', item.Name, item.Id)

  if (!window.electronAPI) {
    console.error('[ContentRow] window.electronAPI 不存在')
    alert('当前环境不支持本地播放功能')
    return
  }

  try {
    const media = await mediaStore.fetchMediaDetail(item.Id)
    console.log('[ContentRow] 获取媒体详情:', media)

    if (!media.Path) {
      throw new Error('未找到媒体文件路径')
    }

    console.log(`[ContentRow] 正在播放: ${item.Name}`)
    console.log(`[ContentRow] 文件路径: ${media.Path}`)

    const result = await window.electronAPI.playMedia(media.Path)
    console.log('[ContentRow] 播放结果:', result)

    if (!result.success) {
      throw new Error(result.error || '打开失败')
    }
  } catch (error) {
    console.error('[ContentRow] 播放失败:', error)
    alert(`播放失败: ${error.message}`)
  }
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
