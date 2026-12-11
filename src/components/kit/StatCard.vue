<script setup lang="ts">
/** Número de destaque com variação e tendência. A variação vem com seta e sinal, não só cor. */
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import SparkLine from './SparkLine.vue'
import type { IconName } from './icons'

const props = defineProps<{ label: string; value: string; delta?: number; hint?: string; trend?: number[]; icon?: IconName; invert?: boolean }>()
const good = computed(() => (props.delta ?? 0) * (props.invert ? -1 : 1) >= 0)
</script>

<template>
  <article class="stat card">
    <p class="top"><span class="label muted lbl">{{ label }}</span><AppIcon v-if="icon" :name="icon" class="ico" /></p>
    <p class="value num">{{ value }}</p>
    <p v-if="delta !== undefined || hint" class="foot">
      <span v-if="delta !== undefined" class="delta num" :data-good="good">
        <AppIcon :name="delta >= 0 ? 'arrowUp' : 'arrowDown'" />{{ delta >= 0 ? '+' : '' }}{{ delta.toFixed(1).replace('.', ',') }}%
      </span>
      <span v-if="hint" class="muted">{{ hint }}</span>
    </p>
    <SparkLine v-if="trend" :values="trend" :tone="good ? 'accent' : 'danger'" />
  </article>
</template>

<style scoped>
@layer components {
  .stat { gap: var(--space-2); padding: var(--space-4) var(--space-4); }
  @media (width >= 48rem) { .stat { padding: var(--card-pad); } }
  .top { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-2); }
  .lbl { min-inline-size: 0; }
  .ico { color: var(--color-text-muted); }
  .value { font: 700 clamp(1.35rem, 1.05rem + 1vw, 2rem) / 1.05 var(--font-display); letter-spacing: -0.03em; overflow-wrap: anywhere; }
  .foot { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; font-size: var(--text-xs); }
  .delta { display: inline-flex; align-items: center; gap: 0.15rem; font-weight: 600; }
  .delta[data-good="true"] { color: var(--color-success); }
  .delta[data-good="false"] { color: var(--color-danger); }
}
</style>
