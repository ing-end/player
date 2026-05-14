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

    <div class="library-grid" v-if="!mediaStore.loading && mediaStore.libraryItems.length">
      <MediaCard
        v-for="item in mediaStore.libraryItems"
        :key="item.Id"
        :media="item"
        @click="goToDetail(item.Id)"
        @play="handlePlay(item)"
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
import { useMediaStore } from '@renderer/stores/media-store'
import MediaCard from '@renderer/components/MediaCard.vue'

const route = useRoute()
const router = useRouter()
const mediaStore = useMediaStore()

const sortBy = ref('DateCreated')
const currentLibraryId = ref(route.params.libraryId || null)

const pageTitle = computed(() => {
  const library = mediaStore.libraryViews.find(v => v.Id === currentLibraryId.value)
  return library?.Name || '媒体库'
})

onMounted(async () => {
  await loadLibrary()
})

watch(() => route.params.libraryId, (newLibraryId) => {
  if (newLibraryId) {
    currentLibraryId.value = newLibraryId
    loadLibrary()
  }
})

async function handleSortChange() {
  await loadLibrary()
}

async function loadLibrary() {
  if (!currentLibraryId.value) {
    if (mediaStore.libraryViews.length > 0) {
      currentLibraryId.value = mediaStore.libraryViews[0].Id
      router.replace({ name: 'Library', params: { libraryId: currentLibraryId.value } })
      await loadLibrary()
    }
    return
  }

  try {
    await mediaStore.fetchLibraryItems(currentLibraryId.value, {
      sortBy: sortBy.value
    })
  } catch (error) {
    console.error('[LibraryView] 加载失败:', error)
  }
}

function goToDetail(id) {
  router.push({ name: 'Detail', params: { id } })
}

async function handlePlay(item) {
  console.log('[LibraryView] 点击播放:', item.Name, item.Id)

  if (!window.electronAPI) {
    console.error('[LibraryView] window.electronAPI 不存在')
    alert('当前环境不支持本地播放功能')
    return
  }

  try {
    const media = await mediaStore.fetchMediaDetail(item.Id)
    console.log('[LibraryView] 获取媒体详情:', media)

    if (!media.Path) {
      throw new Error('未找到媒体文件路径')
    }

    console.log(`[LibraryView] 正在播放: ${item.Name}`)
    console.log(`[LibraryView] 文件路径: ${media.Path}`)

    const result = await window.electronAPI.playMedia(media.Path)
    console.log('[LibraryView] 播放结果:', result)

    if (!result.success) {
      throw new Error(result.error || '打开失败')
    }
  } catch (error) {
    console.error('[LibraryView] 播放失败:', error)
    alert(`播放失败: ${error.message}`)
  }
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

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
