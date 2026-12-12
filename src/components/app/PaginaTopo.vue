<script setup lang="ts">
/** Topo das páginas da área logada: título grande, uma linha de apoio e ações à direita. */
defineProps<{ title: string; text?: string }>()
</script>

<template>
  <header class="topo">
    <div class="topo-texto">
      <h1 class="topo-titulo">{{ title }}</h1>
      <p v-if="text" class="topo-apoio">{{ text }}</p>
    </div>
    <div v-if="$slots.default" class="topo-acoes"><slot /></div>
  </header>
</template>

<style scoped>
@layer components {
  .topo { display: flex; align-items: end; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; }
  .topo-texto { display: grid; gap: var(--space-2); }
  .topo-titulo { font-size: clamp(2rem, 1.4rem + 1.6vw, 2.8rem); letter-spacing: -0.04em; line-height: 1; }
  .topo-apoio { color: var(--color-text-muted); font-size: var(--text-md); }
  .topo-acoes { display: flex; gap: var(--space-2); flex-wrap: wrap; }
}
</style>
