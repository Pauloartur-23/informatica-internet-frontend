<script setup lang="ts">
/**
 * Menu suspenso (padrão "menu button"): Enter/Espaço/↓ abre, ↑↓ navegam, Home/End, Esc fecha e devolve o foco.
 * Itens com `to` navegam, com `action` executam. `separator: true` desenha uma linha antes do item.
 * Gatilho próprio pelo slot #trigger (recebe `open`); sem ele, um botão com o label.
 */
import { nextTick, onUnmounted, ref, useId } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

export interface MenuItem { label: string; icon?: IconName; to?: RouteLocationRaw; action?: () => void; danger?: boolean; disabled?: boolean; separator?: boolean; hint?: string }
const props = withDefaults(defineProps<{ label: string; items: MenuItem[]; align?: 'start' | 'end'; icon?: IconName; iconOnly?: boolean }>(), { align: 'end' })

const open = ref(false)
const root = ref<HTMLElement>()
const button = ref<HTMLButtonElement>()
const uid = useId()

const entries = () => [...(root.value?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [])]
async function show(focus: 'first' | 'last' = 'first') {
  open.value = true
  await nextTick()
  const list = entries()
  ;(focus === 'first' ? list[0] : list.at(-1))?.focus()
  document.addEventListener('pointerdown', onOutside, true)
}
function hide(returnFocus = true) {
  open.value = false
  document.removeEventListener('pointerdown', onOutside, true)
  if (returnFocus) button.value?.focus()
}
function onOutside(e: Event) {
  if (!root.value?.contains(e.target as Node)) hide(false)
}
function onTriggerKey(e: KeyboardEvent) {
  if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show('first') }
  if (e.key === 'ArrowUp') { e.preventDefault(); show('last') }
}
function onMenuKey(e: KeyboardEvent) {
  const list = entries()
  const i = list.indexOf(document.activeElement as HTMLElement)
  const go = (n: number) => { e.preventDefault(); list[(n + list.length) % list.length]?.focus() }
  if (e.key === 'ArrowDown') go(i + 1)
  else if (e.key === 'ArrowUp') go(i - 1)
  else if (e.key === 'Home') go(0)
  else if (e.key === 'End') go(list.length - 1)
  else if (e.key === 'Escape') { e.preventDefault(); hide() }
  else if (e.key === 'Tab') hide(false)
}
function run(item: MenuItem) {
  if (item.disabled) return
  item.action?.()
  hide(!item.to)
}
onUnmounted(() => document.removeEventListener('pointerdown', onOutside, true))
defineExpose({ show, hide })
</script>

<template>
  <div ref="root" class="dropdown">
    <button
      ref="button"
      type="button"
      class="trigger"
      :class="{ 'is-icon': iconOnly }"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="`${uid}-menu`"
      :aria-label="iconOnly ? label : undefined"
      :title="iconOnly ? label : undefined"
      @click="open ? hide() : show()"
      @keydown="onTriggerKey"
    >
      <slot name="trigger" :open="open">
        <AppIcon v-if="icon" :name="icon" />
        <span v-if="!iconOnly">{{ label }}</span>
        <AppIcon v-if="!iconOnly" name="chevronDown" class="chev" />
      </slot>
    </button>
    <Transition name="pop">
      <div v-if="open" :id="`${uid}-menu`" class="menu" role="menu" :aria-label="props.label" :data-align="align" @keydown="onMenuKey">
        <template v-for="item in items" :key="item.label">
          <hr v-if="item.separator" class="sep" />
          <component
            :is="item.to ? RouterLink : 'button'"
            v-bind="item.to ? { to: item.to } : { type: 'button' }"
            role="menuitem"
            tabindex="-1"
            class="item"
            :data-danger="item.danger || undefined"
            :aria-disabled="item.disabled || undefined"
            @click="run(item)"
          >
            <AppIcon v-if="item.icon" :name="item.icon" />
            <span class="grow">{{ item.label }}</span>
            <kbd v-if="item.hint">{{ item.hint }}</kbd>
          </component>
        </template>
        <slot name="footer" />
      </div>
    </Transition>
  </div>
</template>

<style scoped>
@layer components {
  .dropdown { position: relative; display: inline-flex; }
  .trigger {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-block-size: var(--control-h);
    padding: 0 var(--space-3);
    border: var(--line);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    font: 600 var(--text-sm) / 1 var(--font-text);
  }
  .trigger.is-icon { padding: 0; aspect-ratio: 1; justify-content: center; border-color: transparent; background: transparent; color: var(--color-text-muted); }
  .trigger[aria-expanded="true"] { border-color: var(--color-text-muted); }
  @media (hover: hover) { .trigger.is-icon:hover { background: var(--color-surface); color: var(--color-text); } }
  .chev { inline-size: 0.9em; transition: rotate var(--dur-fast) var(--ease-ui); }
  .trigger[aria-expanded="true"] .chev { rotate: 180deg; }
  .menu {
    position: absolute;
    inset-block-start: calc(100% + 0.4rem);
    z-index: var(--z-dropdown);
    display: grid;
    min-inline-size: 13rem;
    padding: var(--space-1);
    border: var(--line);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    box-shadow: var(--shadow-pop);
    transform-origin: top;
  }
  .menu[data-align="end"] { inset-inline-end: 0; transform-origin: top right; }
  .menu[data-align="start"] { inset-inline-start: 0; transform-origin: top left; }
  .item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-sm);
    font-size: var(--text-sm);
    text-align: start;
    color: var(--color-text);
  }
  .item:focus-visible { outline: none; background: var(--color-surface-2); }
  @media (hover: hover) { .item:hover { background: var(--color-surface-2); } }
  .item[data-danger] { color: var(--color-danger); }
  .item[aria-disabled="true"] { opacity: 0.45; cursor: not-allowed; }
  .grow { flex: 1; }
  .sep { margin: var(--space-1) 0; border: 0; border-block-start: var(--line); }
  .pop-enter-active { transition: opacity var(--dur-fast) var(--ease-ui), scale var(--dur-base) var(--ease-soft); }
  .pop-leave-active { transition: opacity 120ms var(--ease-ui), scale 120ms var(--ease-ui); }
  .pop-enter-from, .pop-leave-to { opacity: 0; scale: 0.96; }
}
</style>
