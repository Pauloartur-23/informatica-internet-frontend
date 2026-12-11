<script setup lang="ts">
/** Pilha de toasts que sobem do rodapé (slide-up-banner do motionsites, R16). */
import { useToast } from '@/composables/useToast'
const { list, dismiss } = useToast()
function act(id: number, run: () => void) {
  run()
  dismiss(id)
}
</script>

<template>
  <div class="toast-region" role="status" aria-live="polite">
    <TransitionGroup name="toast" tag="div" class="stack">
      <div v-for="t in list" :key="t.id" class="toast" :data-tone="t.tone">
        <span class="dot" aria-hidden="true" />
        <p>{{ t.text }}</p>
        <button v-if="t.action" type="button" class="act" @click="act(t.id, t.action.run)">{{ t.action.label }}</button>
        <button type="button" class="close" aria-label="Fechar aviso" @click="dismiss(t.id)">×</button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
@layer components {
  .toast-region { position: fixed; inset: auto var(--gutter) var(--gutter) auto; z-index: var(--z-top); max-inline-size: calc(100% - 2 * var(--gutter)); }
  .stack { display: grid; justify-items: end; gap: var(--space-2); }
  .toast {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
    border: var(--line);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    box-shadow: 0 18px 40px oklch(0% 0 0 / 0.35);
    font-size: var(--text-sm);
  }
  .dot { flex: none; inline-size: 0.5rem; aspect-ratio: 1; border-radius: var(--radius-full); background: var(--tone, var(--color-accent)); }
  .toast[data-tone="success"] { --tone: var(--color-success); }
  .toast[data-tone="error"] { --tone: var(--color-danger); }
  .toast[data-tone="info"] { --tone: var(--color-info); }
  .act { padding: var(--space-1) var(--space-2); border-radius: var(--radius-sm); color: var(--color-accent-text); font-weight: 700; }
  .close { display: grid; place-items: center; flex: none; inline-size: 2rem; aspect-ratio: 1; border-radius: var(--radius-sm); font-size: 1.2rem; color: var(--color-text-muted); }
  .toast-move { transition: translate 0.35s var(--ease-soft); }
  .toast-enter-active { transition: translate 0.35s cubic-bezier(.16, 1, .3, 1), opacity 0.35s; }
  .toast-leave-active { position: absolute; transition: translate 0.2s var(--ease-ui), opacity 0.2s; }
  .toast-enter-from { translate: 0 120%; opacity: 0; }
  .toast-leave-to { translate: 40% 0; opacity: 0; }
}
</style>
