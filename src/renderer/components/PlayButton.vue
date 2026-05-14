<template>
  <button
    class="btn btn-primary"
    @click="handlePlay"
    :disabled="loading"
  >
    <svg v-if="!loading" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
    <svg v-else class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="10"/>
    </svg>
    {{ loading ? '正在打开...' : '播放' }}
  </button>
</template>

<script setup>
import { ref } from 'vue'
import { useMediaStore } from '@renderer/stores/media-store'

const props = defineProps({
  mediaId: {
    type: String,
    required: true
  },
  mediaTitle: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['play-success', 'play-error'])
const loading = ref(false)

async function handlePlay() {
  if (loading.value) return

  loading.value = true
  try {
    const mediaStore = useMediaStore()
    const media = await mediaStore.fetchMediaDetail(props.mediaId)

    if (!media.Path) {
      throw new Error('未找到媒体文件路径')
    }

    console.log(`[PlayButton] 正在播放: ${props.mediaTitle}`)
    console.log(`[PlayButton] 文件路径: ${media.Path}`)

    const result = await window.electronAPI.playMedia(media.Path)

    if (result.success) {
      emit('play-success', media)
    } else {
      throw new Error(result.error || '打开失败')
    }

  } catch (error) {
    console.error('[PlayButton] 播放失败:', error)
    emit('play-error', error.message)
    alert(`播放失败: ${error.message}`)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.btn-primary {
  background: var(--color-primary);
  color: #fff;
  padding: 13px 30px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  transition: all 0.25s ease;
  box-shadow: var(--shadow-button);
}

.btn-primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-button-hover);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary svg {
  width: 18px;
  height: 18px;
}
</style>
