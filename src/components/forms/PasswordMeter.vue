<script setup lang="ts">
/** Medidor de força da senha: 4 barras que acendem. */
import { computed } from 'vue'
import { strength } from '@/composables/validators'

const props = defineProps<{ value: string }>()
const score = computed(() => strength(props.value))
const label = computed(() => ['Muito fraca', 'Fraca', 'Média', 'Boa', 'Forte'][score.value])
</script>

<template>
  <div v-if="value" class="meter" :data-score="score">
    <span v-for="i in 4" :key="i" class="bar" :data-on="i <= score" />
    <span class="label muted">{{ label }}</span>
  </div>
</template>

<style scoped>
@layer components {
  .meter { display: grid; grid-template-columns: repeat(4, 1fr) auto; align-items: center; gap: var(--space-1); }
  .bar { block-size: 3px; border-radius: var(--radius-full); background: var(--color-line); transition: background-color var(--dur-base) var(--ease-ui); }
  .meter[data-score="1"] .bar[data-on="true"] { background: var(--color-danger); }
  .meter[data-score="2"] .bar[data-on="true"] { background: var(--color-accent); }
  .meter:is([data-score="3"], [data-score="4"]) .bar[data-on="true"] { background: var(--color-success); }
  .label { margin-inline-start: var(--space-2); }
}
</style>
