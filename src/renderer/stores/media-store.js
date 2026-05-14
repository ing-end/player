import { defineStore } from 'pinia'
import jellyfinApi from '@renderer/services/jellyfin-api'

export const useMediaStore = defineStore('media', {
  state: () => ({
    continueWatching: [],
    latestAdded: [],
    libraryItems: [],
    currentItemType: 'Movie',
    currentMedia: null,
    libraryViews: [],

    loading: false,
    error: null
  }),

  actions: {
    async fetchHomeData() {
      this.loading = true
      this.error = null

      try {
        const [continueWatching, latestAdded] = await Promise.all([
          jellyfinApi.getContinueWatching(10),
          jellyfinApi.getLatest(null, 20)
        ])

        this.continueWatching = continueWatching
        this.latestAdded = latestAdded
      } catch (error) {
        this.error = error.message
        console.error('[MediaStore] Failed to fetch home data:', error)
      } finally {
        this.loading = false
      }
    },

    async fetchLibraryViews() {
      try {
        this.libraryViews = await jellyfinApi.getLibraryViews()
      } catch (error) {
        console.error('[MediaStore] Failed to fetch library views:', error)
      }
    },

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

    async fetchMediaDetail(itemId) {
      this.loading = true
      this.error = null

      try {
        this.currentMedia = await jellyfinApi.getItem(itemId)
        return this.currentMedia
      } catch (error) {
        this.error = error.message
        console.error('[MediaStore] Failed to fetch media detail:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    setItemType(type) {
      this.currentItemType = type
      this.libraryItems = []
    }
  }
})
