import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '@renderer/stores/auth-store'

console.log('[Router] ========== 路由初始化 ==========')

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@renderer/views/LoginView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    name: 'Home',
    component: () => import('@renderer/views/HomeView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/library/:libraryId?',
    name: 'Library',
    component: () => import('@renderer/views/LibraryView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/detail/:id',
    name: 'Detail',
    component: () => import('@renderer/views/DetailView.vue'),
    meta: { requiresAuth: true }
  }
]

console.log('[Router] 路由数量:', routes.length)
console.log('[Router] 路由列表:', routes.map(r => `${r.path} -> ${r.name}`).join(', '))

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  console.log(`[Router] 导航: ${from.path || '(initial)'} -> ${to.path} (${to.name})`)
  const authStore = useAuthStore()
  console.log('[Router] 认证状态:', authStore.isLoggedIn, 'accessToken:', !!authStore.accessToken)

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    console.log('[Router] 未认证，重定向到 Login')
    next({ name: 'Login' })
  } else if (to.name === 'Login' && authStore.isLoggedIn) {
    console.log('[Router] 已认证，重定向到 Home')
    next({ name: 'Home' })
  } else {
    console.log('[Router] 允许导航')
    next()
  }
})

router.afterEach((to, from) => {
  console.log(`[Router] ✅ 导航完成: ${to.path} (${to.name})`)
})

console.log('[Router] ========== 路由初始化完成 ==========')

export default router
