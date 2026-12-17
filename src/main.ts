import './styles/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { site } from './config/site'
import { useAuthStore } from './stores/auth'
import { useUiStore } from './stores/ui'

const app = createApp(App).use(createPinia())
useUiStore()
// Confirma com o backend a sessão salva antes da primeira rota
await useAuthStore().init()
app.use(router)

router.afterEach((to) => {
  document.title = to.meta.title && to.name !== 'inicio' ? `${to.meta.title} | ${site.name}` : `${site.name} · ${site.tagline}`
})

router.isReady().then(() => app.mount('#app'))

// App instalável (PWA): só no build de produção, para não atrapalhar o recarregamento do Vite
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
