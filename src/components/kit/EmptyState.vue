<script setup lang="ts">
/** Estado vazio que explica o que falta e dá a próxima ação (slot default). */
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'
withDefaults(defineProps<{ title: string; text?: string; icon?: IconName; compact?: boolean }>(), { icon: 'inbox' })
</script>

<template>
  <div class="empty" :data-compact="compact || undefined">
    <span class="mark" aria-hidden="true"><AppIcon :name="icon" /></span>
    <h3 class="title">{{ title }}</h3>
    <p v-if="text" class="text">{{ text }}</p>
    <div v-if="$slots.default" class="actions"><slot /></div>
  </div>
</template>

<style scoped>
@layer components {
  .empty { display: grid; justify-items: center; gap: var(--space-3); padding: var(--space-16) var(--space-6); text-align: center; }
  .empty[data-compact] { padding: var(--space-8) var(--space-4); }
  .mark {
    display: grid;
    place-items: center;
    inline-size: 3.5rem;
    aspect-ratio: 1;
    margin-block-end: var(--space-2);
    border: 1px dashed var(--color-line);
    border-radius: var(--radius-md);
    color: var(--color-accent-text);
    font-size: 1.4rem;
  }
  .title { font-size: var(--text-lg); letter-spacing: -0.02em; }
  .text { max-inline-size: 38ch; color: var(--color-text-muted); font-size: var(--text-sm); }
  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); margin-block-start: var(--space-2); }
}
</style>
