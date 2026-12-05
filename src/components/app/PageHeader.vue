<script setup lang="ts">
/** Cabeçalho das páginas do painel: rótulo, título, descrição e ações à direita. */
defineProps<{ title: string; description?: string; eyebrow?: string }>()
</script>

<template>
  <header class="ph">
    <div class="texts">
      <p v-if="eyebrow" class="label accent">{{ eyebrow }}</p>
      <h1 class="title">{{ title }}</h1>
      <p v-if="description" class="desc">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="acts"><slot /></div>
  </header>
</template>

<style scoped>
@layer components {
  .ph { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; }
  .texts { display: grid; gap: var(--space-2); min-inline-size: 0; }
  .title { font-size: var(--text-xl); letter-spacing: -0.035em; line-height: 1; }
  .desc { color: var(--color-text-muted); font-size: var(--text-sm); }
  .acts { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
}
</style>
