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
import jellyfinApi from '@renderer/services/jellyfin-api'
import { formatDate } from '@renderer/utils/formatters'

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
