/**
 * Avisos rápidos no canto da tela ("Senha alterada", "Arquivo enviado").
 * Empilha até 3; cada um some sozinho e pode ter uma ação ("Desfazer"). O <SiteToast> do App mostra.
 */
import { ref } from 'vue'

export interface Toast { id: number; text: string; tone: 'success' | 'info' | 'error'; action?: { label: string; run: () => void } }

const list = ref<Toast[]>([])
const timers = new Map<number, number>()
let seq = 0

function dismiss(tid?: number) {
  const target = tid ?? list.value[0]?.id
  list.value = list.value.filter((t) => t.id !== target)
  if (target !== undefined) clearTimeout(timers.get(target))
}

export function useToast() {
  function show(text: string, tone: Toast['tone'] = 'success', ms = 3600, action?: Toast['action']) {
    const t: Toast = { id: ++seq, text, tone, action }
    list.value = [...list.value.slice(-2), t]
    timers.set(t.id, window.setTimeout(() => dismiss(t.id), ms))
    return t.id
  }
  return { list, show, dismiss }
}
