<script setup lang="ts">
/** Visão em tabela de um gráfico (acessibilidade e conferência de números). */
defineProps<{ caption: string; labels: string[]; series: { name: string; values: number[] }[]; format: (v: number) => string }>()
</script>

<template>
  <div class="chart-table" data-lenis-prevent>
    <table>
      <caption class="visually-hidden">{{ caption }}</caption>
      <thead><tr><th scope="col">Período</th><th v-for="s in series" :key="s.name" scope="col">{{ s.name }}</th></tr></thead>
      <tbody>
        <tr v-for="(l, i) in labels" :key="l"><th scope="row">{{ l }}</th><td v-for="s in series" :key="s.name" class="num">{{ format(s.values[i] ?? 0) }}</td></tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
@layer components {
  .chart-table { max-block-size: 16rem; overflow: auto; font-size: var(--text-sm); }
  table { inline-size: 100%; border-collapse: collapse; }
  th, td { padding: var(--space-2) var(--space-3); border-block-end: var(--line); text-align: end; }
  th:first-child { text-align: start; }
  thead th { color: var(--color-text-muted); font: 500 var(--text-xs) / 1.2 var(--font-mono); text-transform: uppercase; letter-spacing: 0.06em; position: sticky; inset-block-start: 0; background: var(--color-surface); }
  tbody th { font-weight: 500; }
}
</style>
