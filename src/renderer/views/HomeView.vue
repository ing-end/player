<template>
  <div class="home-view">
    <HeroBanner
      v-if="featuredItem"
      :featured-item="featuredItem"
      @info="goToDetail(featuredItem.Id)"
    />

    <div class="home-content">
      <ContentRow
        v-if="mediaStore.continueWatching.length"
        title="继续观看"
        :items="mediaStore.continueWatching"
        :show-progress="true"
        :view-all-link="{ name: 'Library' }"
      >
        <template #icon>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
        </template>
      </ContentRow>

      <ContentRow
        v-if="mediaStore.latestAdded.length"
        title="最近添加"
        :items="mediaStore.latestAdded"
        :view-all-link="{ name: 'Library' }"
      >
        <template #icon>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        </template>
      </ContentRow>

      <div v-if="mediaStore.loading && !mediaStore.continueWatching.length" class="loading-state">
        <div class="spinner"></div>
        <p>正在加载内容...</p>
      </div>

      <div v-if="mediaStore.error" class="error-state">
        <p>{{ mediaStore.error }}</p>
        <button @click="refreshData" class="btn-retry">重试</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useMediaStore } from '@renderer/stores/media-store'
import HeroBanner from '@renderer/components/HeroBanner.vue'
import ContentRow from '@renderer/components/ContentRow.vue'

const router = useRouter()
const mediaStore = useMediaStore()

const featuredItem = computed(() => {
  if (mediaStore.latestAdded.length > 0) {
    return mediaStore.latestAdded[0]
  }
  if (mediaStore.continueWatching.length > 0) {
    return mediaStore.continueWatching[0]
  }
  return null
})

onMounted(async () => {
  await refreshData()
})

async function refreshData() {
  await mediaStore.fetchHomeData()
}

function goToDetail(id) {
  router.push({ name: 'Detail', params: { id } })
}
</script>

<style scoped>
.home-view {
  min-height: 100vh;
}

.home-content {
  position: relative;
  z-index: 2;
  margin-top: -80px;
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
</style>
