<template>
  <div class="detail-view" v-if="media">
    <div class="detail-header">
      <button class="back-btn" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="15 18 9 12 15 6"/>
        </svg>
        返回
      </button>
    </div>

    <div class="detail-content">
      <div class="poster-section">
        <div class="poster-image">
          <!-- Primary图片 -->
          <img
            v-if="posterUrl"
            :src="posterUrl"
            :alt="media.Name"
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
        </div>
      </div>

      <div class="info-section">
        <h1 class="detail-title">{{ media.Name }}</h1>

        <div class="detail-meta">
          <span v-if="year">{{ year }}</span>
          <span class="meta-tag" v-if="media.OfficialRating">
            {{ media.OfficialRating }}
          </span>
          <span v-if="duration">{{ duration }}</span>
          <span class="quality-badge">HD</span>
          <span v-if="media.CommunityRating" class="rating">
            ⭐ {{ rating }}
          </span>
        </div>

        <div class="action-buttons">
          <PlayButton
            :media-id="media.Id"
            :media-title="media.Name"
          />
        </div>

        <div class="description-section">
          <h2 class="section-title">剧情简介</h2>
          <p class="description-text">{{ media.Overview || '暂无简介' }}</p>
        </div>

        <div class="genres-section" v-if="media.Genres?.length">
          <h2 class="section-title">类型</h2>
          <div class="genres-list">
            <span
              v-for="genre in media.Genres"
              :key="genre"
              class="genre-tag"
            >
              {{ genre }}
            </span>
          </div>
        </div>

        <div class="file-info" v-if="media.Path">
          <h2 class="section-title">文件路径</h2>
          <code class="file-path">{{ media.Path }}</code>
        </div>
      </div>
    </div>

    <div v-if="mediaStore.loading && !media" class="loading-state">
      <div class="spinner"></div>
      <p>正在加载详情...</p>
    </div>

    <div v-if="mediaStore.error && !media" class="error-state">
      <p>{{ mediaStore.error }}</p>
      <button @click="loadDetail" class="btn-retry">重试</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMediaStore } from '@renderer/stores/media-store'
import PlayButton from '@renderer/components/PlayButton.vue'
import jellyfinApi from '@renderer/services/jellyfin-api'
import { formatDate, formatDuration, formatRating } from '@renderer/utils/formatters'

const route = useRoute()
const router = useRouter()
const mediaStore = useMediaStore()

const media = computed(() => mediaStore.currentMedia)

const posterUrl = computed(() => {
  if (media.value?.Id) {
    return jellyfinApi.getBestImageUrl(media.value, 600)
  }
  return null
})

const iconType = computed(() => {
  const type = media.value?.Type
  if (type === 'Movie') return 'movie'
  if (type === 'Series' || type === 'Episode') return 'series'
  return 'default'
})

const year = computed(() => {
  return media.value?.PremiereDate
    ? formatDate(media.value.PremiereDate)
    : ''
})

const duration = computed(() => {
  return media.value?.RunTimeTicks
    ? formatDuration(media.value.RunTimeTicks)
    : ''
})

const rating = computed(() => {
  return media.value?.CommunityRating
    ? formatRating(media.value.CommunityRating)
    : ''
})

onMounted(async () => {
  await loadDetail()
})

async function loadDetail() {
  try {
    await mediaStore.fetchMediaDetail(route.params.id)
  } catch (error) {
    console.error('[DetailView] 加载失败:', error)
  }
}

function goBack() {
  router.back()
}
</script>

<style scoped>
.detail-view {
  padding: 24px var(--content-padding);
  min-height: 100vh;
}

.detail-header {
  margin-bottom: 24px;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.back-btn:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
}

.back-btn svg {
  width: 18px;
  height: 18px;
}

.detail-content {
  display: flex;
  gap: 40px;
}

.poster-section {
  flex-shrink: 0;
}

.poster-image {
  width: 300px;
  height: 450px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: linear-gradient(135deg, #e50914 0%, #ff6b35 100%);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.poster-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.default-icon {
  width: 120px;
  height: 120px;
  opacity: 0.25;
}

.info-section {
  flex: 1;
  max-width: 700px;
}

.detail-title {
  font-size: 42px;
  font-weight: bold;
  line-height: var(--line-height-tight);
  margin-bottom: 16px;
  color: var(--text-primary);
}

.detail-meta {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-bottom: 28px;
  font-size: 15px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}

.meta-tag {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 3px;
  font-size: 13px;
  font-weight: 500;
}

.quality-badge {
  color: var(--success);
  font-weight: 600;
  border: 1px solid var(--success);
  padding: 4px 10px;
  border-radius: 3px;
  font-size: 13px;
}

.rating {
  font-weight: 600;
  color: #f5af19;
}

.action-buttons {
  margin-bottom: 32px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.description-section {
  margin-bottom: 28px;
}

.description-text {
  font-size: 15px;
  line-height: var(--line-height-relaxed);
  color: var(--text-secondary);
}

.genres-section {
  margin-bottom: 28px;
}

.genres-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.genre-tag {
  padding: 6px 14px;
  background: var(--bg-hover);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-secondary);
}

.file-info {
  margin-top: 28px;
  padding-top: 28px;
  border-top: 1px solid var(--divider-color);
}

.file-path {
  display: block;
  padding: 12px 16px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-muted);
  word-break: break-all;
  font-family: monospace;
}

.loading-state,
.error-state {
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

@media (max-width: 1024px) {
  .detail-content {
    flex-direction: column;
    align-items: center;
  }

  .poster-image {
    width: 240px;
    height: 360px;
  }

  .info-section {
    max-width: 100%;
  }
}
</style>
