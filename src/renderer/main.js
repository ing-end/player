import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/global.css'
import './styles/variables.css'
import './styles/animations.css'

console.log('[Renderer] ========== 渲染进程启动 ==========')
console.log('[Renderer] window.location.href:', window.location.href)
console.log('[Renderer] window.electronAPI 存在:', !!window.electronAPI)
console.log('[Renderer] window.electronAPI:', window.electronAPI)

const app = createApp(App)

app.use(createPinia())
app.use(router)

console.log('[Renderer] Vue 应用已创建，开始挂载...')

app.mount('#app')

console.log('[Renderer] ✅ Vue 应用挂载完成')
console.log('[Renderer] #app 内容:', document.getElementById('app').innerHTML.substring(0, 200))
console.log('[Renderer] ========== 渲染进程启动完成 ==========')
