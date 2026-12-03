<script setup lang="ts">
/** Paginação com "x–y de z", anterior/próxima e números com reticências. v-model é a página (1…). */
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ total: number; pageSize: number }>()
const page = defineModel<number>({ default: 1 })
const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const from = computed(() => (props.total ? (page.value - 1) * props.pageSize + 1 : 0))
const to = computed(() => Math.min(props.total, page.value * props.pageSize))
const numbers = computed(() => {
  const n = pages.value
  const p = page.value
  const set = new Set([1, n, p - 1, p, p + 1].filter((x) => x >= 1 && x <= n))
  const sorted = [...set].sort((a, b) => a - b)
  const out: (number | '…')[] = []
  sorted.forEach((x, i) => { if (i && x - sorted[i - 1]! > 1) out.push('…'); out.push(x) })
  return out
})
</script>

<template>
  <nav class="pager" aria-label="Paginação">
    <p class="range label muted">{{ from }}–{{ to }} de {{ total }}</p>
    <div class="pages">
      <button type="button" class="pg" :disabled="page <= 1" aria-label="Página anterior" @click="page--"><AppIcon name="chevronLeft" /></button>
      <template v-for="(n, i) in numbers" :key="`${n}-${i}`">
        <span v-if="n === '…'" class="gap" aria-hidden="true">…</span>
        <button v-else type="button" class="pg" :aria-current="n === page ? 'page' : undefined" :aria-label="`Página ${n}`" @click="page = n">{{ n }}</button>
      </template>
      <button type="button" class="pg" :disabled="page >= pages" aria-label="Próxima página" @click="page++"><AppIcon name="chevronRight" /></button>
    </div>
  </nav>
</template>

<style scoped>
@layer components {
  .pager { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; }
  .pages { display: flex; align-items: center; gap: var(--space-1); }
  .pg {
    display: grid;
    place-items: center;
    min-inline-size: 2.1rem;
    block-size: 2.1rem;
    padding: 0 var(--space-2);
    border-radius: var(--radius-sm);
    font: 500 var(--text-sm) / 1 var(--font-mono);
    color: var(--color-text-muted);
  }
  .pg[aria-current="page"] { background: var(--color-accent); color: var(--color-on-accent); }
  .pg[disabled] { opacity: 0.35; cursor: not-allowed; }
  @media (hover: hover) { .pg:hover:not([disabled], [aria-current]) { background: var(--color-surface-2); color: var(--color-text); } }
  .gap { color: var(--color-text-muted); padding-inline: var(--space-1); }
}
</style>
