<script setup lang="ts">
/** Botão de envio de formulário com estado de carregando (spinner + aria-busy). */
defineProps<{ label: string; loading?: boolean }>()
</script>

<template>
  <button class="submit" type="submit" :disabled="loading" :aria-busy="loading">
    <span class="submit-label">{{ label }}</span>
    <span v-if="loading" class="spinner" aria-hidden="true" />
    <svg v-else class="submit-seta" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" /></svg>
  </button>
</template>

<style scoped>
@layer components {
  .submit {
    position: relative; isolation: isolate; overflow: hidden;
    display: inline-flex; align-items: center; justify-content: center; gap: var(--space-3);
    inline-size: 100%; min-block-size: 3.4rem;
    border-radius: var(--radius-md);
    background: linear-gradient(180deg, oklch(74% 0.16 248), oklch(62% 0.21 260));
    color: var(--color-on-accent);
    font: 700 var(--text-md) / 1 var(--font-text);
    box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.35), inset 0 -2px 0 oklch(30% 0.15 264 / 0.35), 0 10px 24px -10px oklch(60% 0.2 258 / 0.8);
    transition: translate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1), box-shadow 0.35s var(--ease-soft), scale 0.15s var(--ease-ui), filter 0.2s ease;
  }
  /* Brilho que atravessa o botão no hover */
  .submit::after {
    content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background: linear-gradient(105deg, transparent 35%, oklch(100% 0 0 / 0.35) 50%, transparent 65%);
    translate: -110% 0;
  }
  .submit-seta { inline-size: 1.1rem; block-size: 1.1rem; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; transition: translate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1); }
  .submit:active { scale: 0.97; translate: 0 1px; }
  .submit[disabled] { cursor: progress; opacity: 0.8; }
  @media (hover: hover) {
    .submit:not([disabled]):hover { translate: 0 -2px; filter: brightness(1.06); box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.4), inset 0 -2px 0 oklch(30% 0.15 264 / 0.35), 0 18px 34px -12px oklch(62% 0.21 258 / 0.95); }
    .submit:not([disabled]):hover::after { translate: 110% 0; transition: translate 0.75s var(--ease-soft); }
    .submit:not([disabled]):hover .submit-seta { translate: 4px 0; }
  }
  @media (prefers-reduced-motion: reduce) { .submit, .submit-seta { transition: none; } .submit::after { display: none; } }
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
