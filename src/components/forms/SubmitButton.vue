<script setup lang="ts">
/** Botão de envio de formulário com estado de carregando (spinner + aria-busy). */
defineProps<{ label: string; loading?: boolean }>()
</script>

<template>
  <button class="submit" type="submit" :disabled="loading" :aria-busy="loading">
    <span class="submit-label">{{ label }}</span>
    <span v-if="loading" class="spinner" aria-hidden="true" />
  </button>
</template>

<style scoped>
@layer components {
  .submit {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    inline-size: 100%;
    min-block-size: 3.25rem;
    border-radius: var(--radius-md);
    background: var(--color-accent);
    color: var(--color-on-accent);
    font: 700 var(--text-md) / 1 var(--font-text);
    transition: background-color var(--dur-fast) var(--ease-ui), scale 150ms var(--ease-ui);
  }
  .submit:active { scale: 0.98; }
  .submit[disabled] { cursor: progress; opacity: 0.75; }
  @media (hover: hover) { .submit:not([disabled]):hover { background: var(--color-accent-hover); } }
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
