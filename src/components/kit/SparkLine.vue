<script setup lang="ts">
/** Mini linha de tendência (decorativa: o número ao lado carrega a informação). */
import { computed } from 'vue'
const props = withDefaults(defineProps<{ values: number[]; tone?: 'accent' | 'success' | 'danger' }>(), { tone: 'accent' })
const d = computed(() => {
  const max = Math.max(...props.values)
  const min = Math.min(...props.values)
  const span = max - min || 1
  return props.values.map((v, i) => `${i ? 'L' : 'M'}${((i / (props.values.length - 1)) * 100).toFixed(1)},${(28 - ((v - min) / span) * 24).toFixed(1)}`).join('')
})
</script>

<template>
  <svg class="spark" :data-tone="tone" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path :d="d" vector-effect="non-scaling-stroke" /></svg>
</template>

<style scoped>
@layer components {
  .spark { inline-size: 100%; block-size: 2rem; overflow: visible; }
  .spark path { fill: none; stroke: var(--series-1); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .spark[data-tone="success"] path { stroke: var(--color-success); }
  .spark[data-tone="danger"] path { stroke: var(--color-danger); }
}
</style>
