import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@renderer/stores/auth-store'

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

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    next({ name: 'Login' })
  } else if (to.name === 'Login' && authStore.isLoggedIn) {
    next({ name: 'Home' })
  } else {
    next()
  }
})

export default router
