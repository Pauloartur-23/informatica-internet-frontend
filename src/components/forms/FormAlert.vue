<script setup lang="ts">
/** Aviso no topo do formulário: erro geral, sucesso ou informação. */
withDefaults(defineProps<{ tone?: 'error' | 'success' | 'info' }>(), { tone: 'info' })
</script>

<template>
  <div class="alert" :data-tone="tone" :role="tone === 'error' ? 'alert' : 'status'">
    <slot />
  </div>
</template>

<style scoped>
@layer components {
  .alert {
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--tone);
    border-inline-start-width: 3px;
    border-radius: var(--radius-sm);
    background: color-mix(in oklch, var(--tone) 10%, transparent);
    font-size: var(--text-sm);
  }
  .alert[data-tone="error"] { --tone: var(--color-danger); }
  .alert[data-tone="success"] { --tone: var(--color-success); }
  .alert[data-tone="info"] { --tone: var(--color-accent); }
}
</style>
