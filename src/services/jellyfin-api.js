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
      limit: options.limit || 50,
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
    return {
      items: response.Items || [],
      totalRecordCount: response.TotalRecordCount || 0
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

    // 创建一个副本以安全地访问 ImageTags
    const imageTags = mediaItem.ImageTags ? {...mediaItem.ImageTags} : {}
    const imageTagsEntries = Object.entries(imageTags)

    console.log('[getBestImageUrl] mediaItem:', {
      id: mediaItem.Id,
      name: mediaItem.Name,
      type: mediaItem.Type,
      ImageTags: imageTags,
      ImageTagsEntries: imageTagsEntries,
      hasImageTags: !!mediaItem.ImageTags
    })

    for (const type of imageTypes) {
      const hasImage = imageTags[type]
      console.log(`[getBestImageUrl] 检查 ${type} 类型:`, hasImage)
      if (hasImage) {
        console.log(`[getBestImageUrl] 使用 ${type} 图片`)
        return this.getImageUrl(mediaItem.Id, type, maxWidth, quality)
      }
    }

    console.log('[getBestImageUrl] 未找到任何图片类型，返回null')
    return null
  }

  getImageUrl(itemId, imageType = 'Primary', maxWidth = 300, quality = 90) {
    const baseURL = authService.baseURL
    const token = authService.token
    return `${baseURL}/Items/${itemId}/Images/${imageType}?maxWidth=${maxWidth}&quality=${quality}&tag=${token}`
  }
}

export default new JellyfinAPI()
