# 多Jellyfin媒体库支持实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将侧边栏从硬编码的导航项改为动态获取Jellyfin媒体库并展示

**Architecture:** 登录时获取所有Library Views，在侧边栏动态生成导航菜单，LibraryView根据路由参数libraryId加载对应库内容

**Tech Stack:** Vue 3 Composition API, Pinia, Vue Router, Jellyfin API

---

## File Structure

| 文件 | 操作 | 职责 |
|------|------|------|
| `src/router/index.js` | 修改 | 将路由参数从`:type`改为`:libraryId` |
| `src/stores/auth-store.js` | 修改 | 在登录成功后和从localStorage加载时调用mediaStore.fetchLibraryViews() |
| `src/stores/media-store.js` | 修改 | 添加fetchLibraryItems时自动设置currentItemType的逻辑 |
| `src/components/Sidebar.vue` | 修改 | 动态生成导航项，根据CollectionType映射图标 |
| `src/views/LibraryView.vue` | 修改 | 根据libraryId加载内容，移除tabs逻辑 |

---

### Task 1: 修改路由参数名

**Files:**
- Modify: `src/router/index.js:18`

- [ ] **Step 1: 修改路由参数名从:type到:libraryId**

```javascript
// 修改前
path: '/library/:type?',

// 修改后
path: '/library/:libraryId?',
```

- [ ] **Step 2: 验证路由修改**

确保路由定义正确，不影响其他路由

---

### Task 2: 修改AuthStore自动获取LibraryViews

**Files:**
- Modify: `src/stores/auth-store.js:20-40` (connectAndLogin方法)
- Modify: `src/stores/auth-store.js:42-61` (loadFromStorage方法)

- [ ] **Step 1: 在connectAndLogin中添加获取LibraryViews**

```javascript
// 在connectAndLogin方法中，登录成功后添加：
import { useMediaStore } from '@/stores/media-store'

// 在 jellyfinApi.resetClient() 之后添加：
const mediaStore = useMediaStore()
await mediaStore.fetchLibraryViews()
```

完整修改后的connectAndLogin方法：

```javascript
async connectAndLogin(serverUrl, username, password) {
  const userInfo = await authService.connect(serverUrl)
  const user = await authService.login(username, password)

  this.serverUrl = authService.baseURL
  this.username = username
  this.userId = authService.userId
  this.accessToken = authService.token
  this.userInfo = userInfo
  this.isAuthenticated = true

  jellyfinApi.resetClient()

  // 新增：获取媒体库列表
  const mediaStore = useMediaStore()
  await mediaStore.fetchLibraryViews()

  localStorage.setItem('jellyfin_auth', JSON.stringify({
    serverUrl: this.serverUrl,
    username: this.username,
    userId: this.userId,
    accessToken: this.accessToken,
    userInfo: this.userInfo
  }))
},
```

- [ ] **Step 2: 在loadFromStorage中添加获取LibraryViews**

```javascript
// 在loadFromStorage方法中，设置isAuthenticated = true之后添加：
const mediaStore = useMediaStore()
await mediaStore.fetchLibraryViews()
```

完整修改后的loadFromStorage方法：

```javascript
loadFromStorage() {
  try {
    const saved = localStorage.getItem('jellyfin_auth')
    if (saved) {
      const data = JSON.parse(saved)
      Object.assign(this.$state, data)

      authService.baseURL = data.serverUrl
      authService.token = data.accessToken
      authService.userId = data.userId

      jellyfinApi.resetClient()

      this.isAuthenticated = true
      
      // 新增：获取媒体库列表
      const mediaStore = useMediaStore()
      mediaStore.fetchLibraryViews()
    }
  } catch (error) {
    console.error('[AuthStore] Failed to load from storage:', error)
    this.logout()
  }
},
```

---

### Task 3: 修改MediaStore支持自动设置ItemType

**Files:**
- Modify: `src/stores/media-store.js:46-65` (fetchLibraryItems方法)

- [ ] **Step 1: 修改fetchLibraryItems，根据libraryViews自动设置ItemType**

```javascript
async fetchLibraryItems(parentId, options = {}) {
  this.loading = true
  this.error = null

  try {
    // 根据parentId查找对应的library，设置正确的ItemType
    const library = this.libraryViews.find(v => v.Id === parentId)
    if (library) {
      const collectionType = library.CollectionType
      if (collectionType === 'movies') {
        this.currentItemType = 'Movie'
      } else if (collectionType === 'tvshows') {
        this.currentItemType = 'Series'
      } else {
        this.currentItemType = options.itemType || 'Movie'
      }
    }

    const result = await jellyfinApi.getItems(parentId, {
      includeItemTypes: [this.currentItemType],
      ...options
    })

    this.libraryItems = result.items
    return result
  } catch (error) {
    this.error = error.message
    console.error('[MediaStore] Failed to fetch library items:', error)
    throw error
  } finally {
    this.loading = false
  }
},
```

---

### Task 4: 修改Sidebar.vue支持动态导航

**Files:**
- Modify: `src/components/Sidebar.vue` (完整修改)

- [ ] **Step 1: 完整替换Sidebar.vue**

完整文件内容：

```vue
<template>
  <aside class="sidebar">
    <div class="logo">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <rect x="2" y="2" width="20" height="20" rx="2.18"/>
        <line x1="7" y1="2" x2="7" y2="22"/>
        <line x1="17" y1="2" x2="17" y2="22"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
      </svg>
      <span>JPlayer</span>
    </div>

    <nav>
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        :class="{ active: isActive(item.path) }"
      >
        <component :is="item.icon" />
        {{ item.label }}
      </router-link>
    </nav>

    <div class="sidebar-footer">
      <button class="logout-btn" @click="handleLogout">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
          <polyline points="16 17 21 12 16 7"/>
          <line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
        退出登录
      </button>
    </div>
  </aside>
</template>

<script setup>
import { h, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth-store'
import { useMediaStore } from '@/stores/media-store'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const mediaStore = useMediaStore()

const HomeIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('path', { d: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }),
      h('polyline', { points: '9 22 9 12 15 12 15 22' })
    ])
  }
}

const MovieIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('rect', { x: '2', y: '2', width: '20', height: '20', rx: '2.18' }),
      h('line', { x1: '7', y1: '2', x2: '7', y2: '22' }),
      h('line', { x1: '17', y1: '2', x2: '17', y2: '22' }),
      h('line', { x1: '2', y1: '12', x2: '22', y2: '12' })
    ])
  }
}

const SeriesIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('rect', { x: '2', y: '7', width: '20', height: '15', rx: '2' }),
      h('polyline', { points: '17 2 12 7 7 2' })
    ])
  }
}

const MusicIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('path', { d: 'M9 18V5l12-2v13' }),
      h('circle', { cx: '6', cy: '18', r: '3' }),
      h('circle', { cx: '18', cy: '16', r: '3' })
    ])
  }
}

const BookIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('path', { d: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20' }),
      h('path', { d: 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z' })
    ])
  }
}

const PhotoIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('rect', { x: '3', y: '3', width: '18', height: '18', rx: '2', ry: '2' }),
      h('circle', { cx: '8.5', cy: '8.5', r: '1.5' }),
      h('polyline', { points: '21 15 16 10 5 21' })
    ])
  }
}

const FolderIcon = {
  render() {
    return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }, [
      h('path', { d: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z' })
    ])
  }
}

function getLibraryIcon(collectionType) {
  switch (collectionType) {
    case 'movies': return MovieIcon
    case 'tvshows': return SeriesIcon
    case 'music': return MusicIcon
    case 'books': return BookIcon
    case 'photos': return PhotoIcon
    default: return FolderIcon
  }
}

const navItems = computed(() => {
  const items = [
    { path: '/', label: '首页', icon: HomeIcon }
  ]

  if (mediaStore.libraryViews && mediaStore.libraryViews.length > 0) {
    mediaStore.libraryViews.forEach(library => {
      items.push({
        path: `/library/${library.Id}`,
        label: library.Name,
        icon: getLibraryIcon(library.CollectionType)
      })
    })
  }

  return items
})

function isActive(path) {
  if (path === '/') {
    return route.path === '/'
  }
  return route.path.startsWith(path)
}

function handleLogout() {
  authStore.logout()
  router.push({ name: 'Login' })
}
</script>

<style scoped>
.sidebar {
  width: var(--sidebar-width);
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  padding: 24px 0;
  flex-shrink: 0;
  height: 100%;
}

.logo {
  padding: 0 24px 32px;
  font-size: 22px;
  font-weight: bold;
  color: var(--color-primary);
  letter-spacing: -0.5px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo svg {
  width: 28px;
  height: 28px;
}

.nav-item {
  padding: 14px 24px;
  cursor: pointer;
  transition: color var(--transition-fast);
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--text-secondary);
  position: relative;
  text-decoration: none;
}

.nav-item:hover {
  color: var(--text-primary);
}

.nav-item.active {
  color: var(--text-primary);
  font-weight: 600;
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: var(--color-primary);
}

.nav-item svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

nav {
  flex: 1;
  overflow-y: auto;
}

.sidebar-footer {
  padding: 16px 24px;
  border-top: 1px solid var(--border-color);
  margin-top: auto;
}

.logout-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 14px;
  color: var(--text-secondary);
  font-size: 14px;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.logout-btn:hover {
  color: var(--error);
  background: rgba(229, 9, 20, 0.1);
}

.logout-btn svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
</style>
```

---

### Task 5: 修改LibraryView.vue使用libraryId

**Files:**
- Modify: `src/views/LibraryView.vue` (完整修改)

- [ ] **Step 1: 完整替换LibraryView.vue**

完整文件内容：

```vue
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
import { useMediaStore } from '@/stores/media-store'
import MediaCard from '@/components/MediaCard.vue'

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
```

---

### Task 6: 提交更改

- [ ] **Step 1: 提交所有更改**

```bash
git add src/router/index.js src/stores/auth-store.js src/stores/media-store.js src/components/Sidebar.vue src/views/LibraryView.vue
git commit -m "feat: 支持多个Jellyfin媒体库，侧边栏动态显示库列表"
```

---

## Spec Self-Review

**1. Spec覆盖检查:**
- ✅ Sidebar组件改进 - Task 4完整实现
- ✅ LibraryView组件改进 - Task 5完整实现
- ✅ Media Store改进 - Task 3完整实现
- ✅ Auth Store自动获取LibraryViews - Task 2完整实现
- ✅ 路由配置修改 - Task 1完整实现
- ✅ 图标映射规则 - Task 4中完整实现
- ✅ 边界情况处理 - Task 4和5中处理

**2. Placeholder扫描:**
- ✅ 无TBD、TODO等占位符
- ✅ 所有代码都有完整实现
- ✅ 所有方法签名一致

**3. 类型一致性:**
- ✅ libraryViews在mediaStore中定义
- ✅ currentItemType在mediaStore中使用
- ✅ 路由参数名:libraryId在所有文件中一致

---

计划已保存到 `docs/superpowers/plans/2026-05-13-multi-library-support.md`。两种执行方式：

**1. Subagent-Driven (推荐)** - 每个任务派发独立subagent，任务间审查，快速迭代

**2. Inline Execution** - 在当前会话中使用executing-plans执行，批量执行带检查点

选择哪种方式？
