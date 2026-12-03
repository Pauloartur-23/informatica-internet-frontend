<script setup lang="ts">
/**
 * Abas com setas do teclado (padrão WAI-ARIA). v-model é o id da aba.
 * O conteúdo vai no slot com o id da aba: <template #geral>…</template>. Sem slot, só a barra (útil com rotas).
 */
import { ref, useId } from 'vue'

const props = defineProps<{ tabs: { id: string; label: string; count?: number }[]; label: string }>()
const model = defineModel<string>({ required: true })
const uid = useId()
const buttons = ref<HTMLButtonElement[]>([])

function onKey(e: KeyboardEvent, i: number) {
  const n = props.tabs.length
  const next = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1
  if (next < 0) return
  e.preventDefault()
  model.value = props.tabs[next]!.id
  buttons.value[next]?.focus()
}
</script>

<template>
  <div class="tabs">
    <div class="bar" role="tablist" :aria-label="label">
      <button
        v-for="(t, i) in tabs"
        :id="`${uid}-tab-${t.id}`"
        :key="t.id"
        ref="buttons"
        type="button"
        role="tab"
        class="tab"
        :aria-selected="model === t.id"
        :aria-controls="$slots[t.id] ? `${uid}-panel-${t.id}` : undefined"
        :tabindex="model === t.id ? 0 : -1"
        @click="model = t.id"
        @keydown="onKey($event, i)"
      >
        {{ t.label }}<span v-if="t.count !== undefined" class="count">{{ t.count }}</span>
      </button>
    </div>
    <template v-for="t in tabs" :key="t.id">
      <div v-if="$slots[t.id] && model === t.id" :id="`${uid}-panel-${t.id}`" role="tabpanel" class="panel" :aria-labelledby="`${uid}-tab-${t.id}`" tabindex="0">
        <slot :name="t.id" />
      </div>
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .tabs { display: grid; gap: var(--space-6); min-inline-size: 0; }
  .bar { display: flex; gap: var(--space-1); border-block-end: var(--line); overflow-x: auto; scrollbar-width: none; }
  .tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-3);
    color: var(--color-text-muted);
    font: 600 var(--text-sm) / 1 var(--font-text);
    white-space: nowrap;
    transition: color var(--dur-fast) var(--ease-ui);
  }
  .tab::after { content: ""; position: absolute; inset: auto 0 -1px; block-size: 2px; background: var(--color-accent); scale: 0 1; transition: scale var(--dur-base) var(--ease-soft); }
  .tab[aria-selected="true"] { color: var(--color-text); }
  .tab[aria-selected="true"]::after { scale: 1 1; }
  @media (hover: hover) { .tab:hover { color: var(--color-text); } }
  .count { padding: 0.1rem 0.4rem; border-radius: var(--radius-full); background: var(--color-surface-2); font: 500 0.7rem / 1.2 var(--font-mono); }
  .panel:focus-visible { outline-offset: 6px; }
}
</style>
