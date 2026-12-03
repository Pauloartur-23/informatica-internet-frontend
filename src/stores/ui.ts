/** Preferências de interface que ficam só neste navegador: tema e sidebar recolhida. */
import { defineStore } from 'pinia'
import { ref, watch, watchEffect } from 'vue'

export type ThemeMode = 'dark' | 'light' | 'system'
const KEY = 'sala:ui'

function load(): { theme: ThemeMode; sidebarCollapsed: boolean } {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { theme: 'dark', sidebarCollapsed: false, ...JSON.parse(raw) }
  } catch {
    // sem storage
  }
  return { theme: 'dark', sidebarCollapsed: false }
}

export const useUiStore = defineStore('ui', () => {
  const saved = load()
  const theme = ref<ThemeMode>(saved.theme)
  const sidebarCollapsed = ref(saved.sidebarCollapsed)

  const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null
  function apply() {
    const light = theme.value === 'light' || (theme.value === 'system' && !!media?.matches)
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
  }
  watchEffect(apply)
  media?.addEventListener('change', apply)

  watch([theme, sidebarCollapsed], () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ theme: theme.value, sidebarCollapsed: sidebarCollapsed.value }))
    } catch {
      // sem storage
    }
  })

  function toggleTheme() {
    theme.value = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
  }

  return { theme, sidebarCollapsed, toggleTheme }
})
