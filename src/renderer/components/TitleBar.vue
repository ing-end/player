<template>
  <div class="titlebar">
    <div class="titlebar-drag-region">
      <div class="titlebar-left">
        <svg class="app-icon" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
        <span class="app-title">JPlayer</span>
      </div>

      <div class="titlebar-right">
        <div class="window-controls">
          <button class="control-btn" @click="handleMinimize" title="最小化">
            <svg viewBox="0 0 12 12" width="12" height="12">
              <line x1="0" y1="6" x2="12" y2="6" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </button>
          <button class="control-btn" @click="handleMaximize" :title="isMaximized ? '还原' : '最大化'">
            <svg viewBox="0 0 12 12" width="12" height="12">
              <rect x="1" y="1" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </button>
          <button class="control-btn close-btn" @click="handleClose" title="关闭">
            <svg viewBox="0 0 12 12" width="12" height="12">
              <line x1="1" y1="1" x2="11" y2="11" stroke="currentColor" stroke-width="1.5"/>
              <line x1="11" y1="1" x2="1" y2="11" stroke="currentColor" stroke-width="1.5"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const isMaximized = ref(false)

function handleMinimize() {
  window.electronAPI.minimizeWindow()
}

function handleMaximize() {
  window.electronAPI.maximizeWindow()
}

function handleClose() {
  window.electronAPI.closeWindow()
}

onMounted(() => {
  document.addEventListener('dblclick', handleDoubleClick)
})

onUnmounted(() => {
  document.removeEventListener('dblclick', handleDoubleClick)
})

function handleDoubleClick(e) {
  if (e.target.closest('.window-controls')) return
  handleMaximize()
}
</script>

<style scoped>
.titlebar {
  height: 36px;
  background: rgba(20, 20, 20, 0.95);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  user-select: none;
  flex-shrink: 0;
}

.titlebar-drag-region {
  -webkit-app-region: drag;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
}

.titlebar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.app-icon {
  width: 16px;
  height: 16px;
  color: var(--color-primary);
}

.app-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  letter-spacing: 0.5px;
}

.titlebar-right {
  display: flex;
  align-items: center;
}

.window-controls {
  display: flex;
  -webkit-app-region: no-drag;
}

.control-btn {
  width: 46px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
}

.control-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.close-btn:hover {
  background: var(--color-primary);
  color: #fff;
}

.control-btn svg {
  width: 12px;
  height: 12px;
}
</style>
