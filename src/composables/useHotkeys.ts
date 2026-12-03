/**
 * Atalhos de teclado do painel. Teclas simples ("?"), combinações ("mod+k", mod = Ctrl ou ⌘)
 * e sequências ("g d"). Ignora quando o foco está num campo de texto (exceto combinações com mod).
 * A lista `shortcuts` alimenta o modal de atalhos, então tudo que for registrado aparece lá.
 */
import { onScopeDispose, reactive } from 'vue'

export interface Shortcut { keys: string; label: string; group: string; run: () => void }
export const shortcuts = reactive<Shortcut[]>([])

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const modLabel = isMac ? '⌘' : 'Ctrl'
export const prettyKeys = (keys: string) => keys.split(' ').map((k) => k.replace('mod', modLabel).replace('+', ' + ').toUpperCase())

let pending = ''
let pendingTimer = 0
let installed = false

function typing(t: EventTarget | null) {
  const el = t as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}
function onKey(e: KeyboardEvent) {
  if (e.defaultPrevented || e.repeat) return
  const key = e.key.toLowerCase()
  const combo = (e.metaKey || e.ctrlKey) ? `mod+${key}` : key
  if (combo.startsWith('mod+')) {
    const hit = shortcuts.find((s) => s.keys === combo)
    if (hit) { e.preventDefault(); hit.run() }
    return
  }
  if (typing(e.target) || e.altKey) return
  const seq = pending ? `${pending} ${key}` : key
  const exact = shortcuts.find((s) => s.keys === seq)
  if (exact) { e.preventDefault(); pending = ''; exact.run(); return }
  if (shortcuts.some((s) => s.keys.startsWith(`${seq} `))) {
    pending = seq
    clearTimeout(pendingTimer)
    pendingTimer = window.setTimeout(() => (pending = ''), 900)
  } else pending = ''
}

/** Registra atalhos enquanto o componente que chamou estiver montado. */
export function useHotkeys(list: Shortcut[]) {
  if (!installed) { window.addEventListener('keydown', onKey); installed = true }
  shortcuts.push(...list)
  onScopeDispose(() => list.forEach((s) => { const i = shortcuts.indexOf(s); if (i >= 0) shortcuts.splice(i, 1) }))
}
