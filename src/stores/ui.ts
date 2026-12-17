/** Preferências de interface que ficam só neste navegador: tema, sidebar recolhida e acessibilidade. */
import { defineStore } from 'pinia'
import { reactive, ref, watch, watchEffect } from 'vue'

export type ThemeMode = 'dark' | 'light' | 'system'
export type TamanhoTexto = 'p' | 'm' | 'g' | 'gg'
export type Densidade = 'confortavel' | 'compacta'
export interface Acessibilidade {
  texto: TamanhoTexto
  contraste: boolean
  semMovimento: boolean
  sublinharLinks: boolean
  espacamento: boolean
  focoForte: boolean
  densidade: Densidade
}
const KEY = 'sala:ui'
const PADRAO: Acessibilidade = { texto: 'm', contraste: false, semMovimento: false, sublinharLinks: false, espacamento: false, focoForte: false, densidade: 'confortavel' }

function load(): { theme: ThemeMode; sidebarCollapsed: boolean; a11y: Acessibilidade } {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw)
      return { theme: d.theme ?? 'dark', sidebarCollapsed: !!d.sidebarCollapsed, a11y: { ...PADRAO, ...(d.a11y ?? {}) } }
    }
  } catch {
    // sem storage
  }
  return { theme: 'dark', sidebarCollapsed: false, a11y: { ...PADRAO } }
}

export const useUiStore = defineStore('ui', () => {
  const saved = load()
  const theme = ref<ThemeMode>(saved.theme)
  const sidebarCollapsed = ref(saved.sidebarCollapsed)
  const a11y = reactive<Acessibilidade>(saved.a11y)

  const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null
  function apply() {
    const light = theme.value === 'light' || (theme.value === 'system' && !!media?.matches)
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
  }
  watchEffect(apply)
  media?.addEventListener('change', apply)

  // Acessibilidade vira atributos no <html>; o CSS em styles/acessibilidade.css faz o resto.
  watchEffect(() => {
    const d = document.documentElement.dataset
    d.texto = a11y.texto
    d.densidade = a11y.densidade
    const liga = (k: string, v: boolean) => { if (v) d[k] = '' ; else delete d[k] }
    liga('contraste', a11y.contraste)
    liga('semMovimento', a11y.semMovimento)
    liga('sublinharLinks', a11y.sublinharLinks)
    liga('espacamento', a11y.espacamento)
    liga('focoForte', a11y.focoForte)
  })

  watch([theme, sidebarCollapsed, a11y], () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ theme: theme.value, sidebarCollapsed: sidebarCollapsed.value, a11y }))
    } catch {
      // sem storage
    }
  }, { deep: true })

  function toggleTheme() {
    theme.value = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
  }
  function restaurarAcessibilidade() { Object.assign(a11y, PADRAO) }

  return { theme, sidebarCollapsed, a11y, toggleTheme, restaurarAcessibilidade }
})
