import { watchEffect } from 'vue'
import { site } from '@/config/site'

/** Título da aba para páginas de detalhe (o router só conhece o tipo da página, não o item). */
export function usePageTitle(get: () => string | undefined) {
  watchEffect(() => {
    const t = get()
    if (t) document.title = `${t} | ${site.name}`
  })
}
