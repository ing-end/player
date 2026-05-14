<template>
  <div class="hero-banner">
    <div class="hero-content" v-if="featuredItem">
      <div class="hero-badge" v-if="featuredItem.CommunityRating >= 8">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
        编辑推荐
      </div>

      <h1 class="hero-title">{{ featuredItem.Name }}</h1>

      <div class="hero-meta">
        <span v-if="year">{{ year }}</span>
        <span class="meta-tag" v-if="featuredItem.OfficialRating">
          {{ featuredItem.OfficialRating }}
        </span>
        <span v-if="duration">{{ duration }}</span>
        <span class="quality-badge">HD</span>
      </div>

      <p class="hero-description">{{ featuredItem.Overview }}</p>

      <div class="hero-buttons">
        <PlayButton
          :media-id="featuredItem.Id"
          :media-title="featuredItem.Name"
        />
        <button class="btn btn-secondary" @click="$emit('info')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="12"/>
            <line x1="12" y1="8" x2="12.01" y2="8"/>
          </svg>
          更多信息
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import PlayButton from './PlayButton.vue'
import { formatDate, formatDuration } from '@renderer/utils/formatters'

const props = defineProps({
  featuredItem: {
    type: Object,
    default: null
  }
})

defineEmits(['info'])

const year = computed(() => {
  return props.featuredItem?.PremiereDate
    ? formatDate(props.featuredItem.PremiereDate)
    : ''
})

const duration = computed(() => {
  return props.featuredItem?.RunTimeTicks
    ? formatDuration(props.featuredItem.RunTimeTicks)
    : ''
})
</script>

<style scoped>
.hero-banner {
  position: relative;
  height: var(--hero-height);
  background: linear-gradient(to right, var(--bg-primary) 0%, rgba(20, 20, 20, 0.7) 40%, transparent 100%),
              linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  display: flex;
  align-items: center;
  padding: 0 var(--content-padding);
  overflow: hidden;
}

.hero-banner::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 200px;
  background: linear-gradient(to top, var(--bg-primary), transparent);
  pointer-events: none;
}

.hero-content {
  position: relative;
  z-index: 1;
  max-width: 580px;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--color-primary);
  padding: 6px 14px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 16px;
  letter-spacing: 0.5px;
}

.hero-title {
  font-size: var(--font-size-hero);
  font-weight: bold;
  margin-bottom: 16px;
  line-height: var(--line-height-tight);
  letter-spacing: -1px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-all;
}

.hero-meta {
  font-size: 15px;
  color: var(--text-secondary);
  margin-bottom: 20px;
  display: flex;
  gap: 16px;
  align-items: center;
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

.hero-description {
  font-size: 15px;
  line-height: var(--line-height-normal);
  color: #ddd;
  margin-bottom: 28px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.hero-buttons {
  display: flex;
  gap: 10px;
}

.btn-secondary {
  background: rgba(109, 109, 110, 0.7);
  color: #fff;
  backdrop-filter: blur(10px);
  padding: 13px 30px;
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  transition: all 0.25s ease;
}

.btn-secondary:hover {
  background: rgba(109, 109, 110, 0.9);
  transform: translateY(-2px);
}

.btn-secondary svg {
  width: 18px;
  height: 18px;
}
</style>
