<script setup lang="ts">
/** Botão de envio de formulário com estado de carregando (spinner + aria-busy). */
defineProps<{ label: string; loading?: boolean }>()
</script>

<template>
  <button class="submit volume volume--cheio" type="submit" :disabled="loading" :aria-busy="loading">
    <span class="submit-label">{{ label }}</span>
    <span v-if="loading" class="spinner" aria-hidden="true" />
    <svg v-else class="submit-seta" data-seta viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" /></svg>
  </button>
</template>

<style scoped>
@layer components {
  .submit {
    display: inline-flex; align-items: center; justify-content: center; gap: var(--space-3);
    inline-size: 100%; min-block-size: 3.4rem;
    border-radius: var(--radius-md);
    font: 700 var(--text-md) / 1 var(--font-text);
  }
  .submit-seta { inline-size: 1.1rem; block-size: 1.1rem; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .submit[disabled] { cursor: progress; opacity: 0.8; }
  .spinner {
    inline-size: 1rem;
    aspect-ratio: 1;
    border: 2px solid currentColor;
    border-inline-end-color: transparent;
    border-radius: var(--radius-full);
    animation: spin 0.7s linear infinite;
  }
  @keyframes spin { to { rotate: 360deg; } }
}
</style>
