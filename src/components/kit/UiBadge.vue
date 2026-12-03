<script setup lang="ts">
/** Etiqueta de status. Tons: neutral, accent, success, warning, danger, info. `dot` põe a bolinha antes. */
withDefaults(defineProps<{ label: string; tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'; dot?: boolean }>(), { tone: 'neutral' })
</script>

<template>
  <span class="badge" :data-tone="tone"><span v-if="dot" class="dot" aria-hidden="true" />{{ label }}</span>
</template>

<style scoped>
@layer components {
  .badge {
    --c: var(--color-text-muted);
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    padding: 0.2rem 0.55rem;
    border: 1px solid color-mix(in oklch, var(--c) 35%, transparent);
    border-radius: var(--radius-full);
    background: color-mix(in oklch, var(--c) 12%, transparent);
    color: var(--c);
    font: 500 var(--text-xs) / 1.2 var(--font-mono);
    letter-spacing: 0.02em;
    white-space: nowrap;
  }
  .badge[data-tone="accent"] { --c: var(--color-accent-text); }
  .badge[data-tone="success"] { --c: var(--color-success); }
  .badge[data-tone="warning"] { --c: var(--color-warning); }
  .badge[data-tone="danger"] { --c: var(--color-danger); }
  .badge[data-tone="info"] { --c: var(--color-info); }
  .dot { inline-size: 0.45em; aspect-ratio: 1; border-radius: var(--radius-full); background: currentColor; }
}
</style>
