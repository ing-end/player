import { defineStore } from 'pinia'
import authService from '@renderer/services/auth-service'
import jellyfinApi from '@renderer/services/jellyfin-api'
import { useMediaStore } from '@renderer/stores/media-store'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    isAuthenticated: false,
    serverUrl: '',
    username: '',
    userId: '',
    accessToken: '',
    userInfo: null
  }),

  getters: {
    isLoggedIn: (state) => state.isAuthenticated && !!state.accessToken
  },

  actions: {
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

          const mediaStore = useMediaStore()
          mediaStore.fetchLibraryViews()
        }
      } catch (error) {
        console.error('[AuthStore] Failed to load from storage:', error)
        this.logout()
      }
    },

    logout() {
      this.$reset()
      localStorage.removeItem('jellyfin_auth')
      authService.baseURL = ''
      authService.token = ''
      authService.userId = ''
    }
  }
})
