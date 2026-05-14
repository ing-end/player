import authService from './auth-service'

class JellyfinAPI {
  constructor() {
    this.client = null
    this.userId = authService.userId
  }

  _getClient() {
    if (!this.client) {
      this.client = authService.getAPIClient()
    }
    return this.client
  }

  resetClient() {
    this.client = null
    this.userId = authService.userId
  }

  async getLibraryViews() {
    const client = this._getClient()
    const response = await client.get(`/Users/${this.userId}/Views`)
    return response.Items || []
  }

  async getItems(parentId, options = {}) {
    const client = this._getClient()
    const params = {
      parentId,
      sortBy: options.sortBy || 'SortName',
      sortOrder: options.sortOrder || 'Ascending',
      includeItemTypes: options.includeItemTypes || ['Movie', 'Series'],
      fields: 'Overview,Genres,CommunityRating,DateCreated,MediaStreams,Path,ImageTags',
      limit: options.limit || 1000,
      startIndex: options.startIndex || 0,
      ...options
    }

    const sortBy = params.sortBy
    const sortOrder = params.sortOrder
    const includeItemTypes = params.includeItemTypes
    const limit = params.limit
    const startIndex = params.startIndex

    delete params.includeItemTypes
    delete params.sortBy
    delete params.sortOrder
    delete params.limit
    delete params.startIndex

    const response = await client.get('/Items', { 
      params: {
        ...params,
        sortBy,
        sortOrder,
        includeItemTypes,
        limit,
        startIndex
      }
    })
    
    let allItems = response.Items || []
    const totalRecordCount = response.TotalRecordCount || 0
    
    // 如果还有更多数据，继续获取
    let currentStartIndex = startIndex + limit
    while (currentStartIndex < totalRecordCount) {
      const nextResponse = await client.get('/Items', { 
        params: {
          ...params,
          sortBy,
          sortOrder,
          includeItemTypes,
          limit,
          startIndex: currentStartIndex
        }
      })
      
      const nextItems = nextResponse.Items || []
      if (nextItems.length === 0) break
      
      allItems = allItems.concat(nextItems)
      currentStartIndex += limit
    }
    
    return {
      items: allItems,
      totalRecordCount
    }
  }

  async getItem(itemId) {
    const client = this._getClient()
    const response = await client.get(`/Items/${itemId}`, {
      params: {
        fields: 'Overview,Genres,CommunityRating,DateCreated,MediaStreams,Path,People,ImageTags'
      }
    })
    return response
  }

  async getContinueWatching(limit = 10) {
    const client = this._getClient()
    const response = await client.get(`/Users/${this.userId}/Items/Resume`, {
      params: {
        limit,
        fields: 'Overview,UserData,CommunityRating,ImageTags',
        MediaTypes: 'Video',
        includeItemTypes: 'Movie,Series'
      }
    })
    return response.Items || []
  }

  async getLatest(parentId, limit = 20) {
    const client = this._getClient()
    const response = await client.get(`/Users/${this.userId}/Items/Latest`, {
      params: {
        parentId,
        limit,
        fields: 'Overview,CommunityRating,DateCreated,ImageTags',
        includeItemTypes: 'Movie,Series'
      }
    })
    return response || []
  }

  getBestImageUrl(mediaItem, maxWidth = 300, quality = 90) {
    if (!mediaItem?.Id) return null

    const imageTypes = ['Primary', 'Art', 'Backdrop', 'Banner', 'Logo', 'Thumb', 'Disc']

    // 首先检查 ImageTags
    const imageTags = mediaItem.ImageTags ? {...mediaItem.ImageTags} : {}

    for (const type of imageTypes) {
      const hasImage = imageTags[type]
      if (hasImage) {
        return this.getImageUrl(mediaItem.Id, type, maxWidth, quality)
      }
    }

    // 如果 ImageTags 为空，检查 ImageBlurHashes
    if (mediaItem.ImageBlurHashes) {
      for (const type of imageTypes) {
        if (mediaItem.ImageBlurHashes[type]) {
          return this.getImageUrl(mediaItem.Id, type, maxWidth, quality)
        }
      }
    }

    return null
  }

  getImageUrl(itemId, imageType = 'Primary', maxWidth = 300, quality = 90) {
    const baseURL = authService.baseURL
    const token = authService.token
    return `${baseURL}/Items/${itemId}/Images/${imageType}?maxWidth=${maxWidth}&quality=${quality}&tag=${token}`
  }
}

export default new JellyfinAPI()
