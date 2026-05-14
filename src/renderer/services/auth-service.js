import axios from 'axios'

class AuthService {
  constructor() {
    this.baseURL = ''
    this.token = ''
    this.userId = ''
  }

  async connect(serverUrl) {
    try {
      const response = await axios.get(`${serverUrl}/System/Info/Public`, {
        timeout: 5000
      })

      this.baseURL = serverUrl.replace(/\/$/, '')
      return response.data
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        throw new Error('无法连接到服务器，请检查地址是否正确')
      }
      throw new Error('网络连接失败')
    }
  }

  async login(username, password) {
    try {
      const response = await axios.post(
        `${this.baseURL}/Users/AuthenticateByName`,
        {
          Username: username,
          Pw: password
        },
        {
          timeout: 10000,
          headers: {
            'X-Emby-Authorization': `MediaBrowser Client="Jellyfin Desktop", Device="Windows", DeviceId="desktop-player", Version="1.0.0"`
          }
        }
      )

      const { User, AccessToken } = response.data
      this.token = AccessToken
      this.userId = User.Id

      return User
    } catch (error) {
      if (error.response?.status === 401) {
        throw new Error('用户名或密码错误')
      }
      const errorMsg = error.response?.data?.Message || '认证失败，请重试'
      throw new Error(errorMsg)
    }
  }

  getAPIClient() {
    const client = axios.create({
      baseURL: this.baseURL,
      timeout: 15000,
      headers: {
        'X-Emby-Token': this.token
      }
    })

    client.interceptors.response.use(
      (response) => response.data,
      (error) => {
        if (error.response?.status === 401) {
          throw new Error('认证已过期，请重新登录')
        }
        if (error.response?.status === 404) {
          throw new Error('请求的资源不存在')
        }
        if (!error.response) {
          throw new Error('网络连接失败，请检查服务器状态')
        }
        return Promise.reject(error)
      }
    )

    return client
  }
}

export default new AuthService()
