<template>
  <div class="app-container">
    <div class="app-body">
      <TitleBar />
      <div class="app-content">
        <Sidebar v-if="isAuthenticated" />
        <main class="main-content">
          <router-view />
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@renderer/stores/auth-store'
import Sidebar from '@renderer/components/Sidebar.vue'
import TitleBar from '@renderer/components/TitleBar.vue'

const route = useRoute()
const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isLoggedIn)

// 路由变化时重置滚动位置
watch(() => route.path, () => {
  const mainContent = document.querySelector('.main-content')
  if (mainContent) {
    mainContent.scrollTop = 0
  }
})
</script>

<style scoped>
.app-container {
  display: flex;
  height: 100vh;
  background: var(--bg-primary);
}

.app-body {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}

.app-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.main-content {
  flex: 1;
  overflow-y: auto;
}
</style>
