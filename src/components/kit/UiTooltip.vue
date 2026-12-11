<script setup lang="ts">
/**
 * Dica curta ao passar o mouse ou focar. Liga aria-describedby no primeiro elemento focável do slot.
 * Não ponha informação essencial só aqui: no toque ela não aparece.
 */
import { onMounted, ref, useId } from 'vue'
withDefaults(defineProps<{ text: string; side?: 'top' | 'bottom' }>(), { side: 'top' })
const wrap = ref<HTMLElement>()
const uid = useId()
onMounted(() => wrap.value?.querySelector('a, button, input, [tabindex]')?.setAttribute('aria-describedby', `${uid}-tip`))
</script>

<template>
  <span ref="wrap" class="tip-wrap">
    <slot />
    <span :id="`${uid}-tip`" role="tooltip" class="tip" :data-side="side">{{ text }}</span>
  </span>
</template>

<style scoped>
@layer components {
  .tip-wrap { position: relative; display: inline-flex; }
  .tip {
    position: absolute;
    inset-inline-start: 50%;
    z-index: var(--z-dropdown);
    padding: 0.35rem 0.55rem;
    border-radius: var(--radius-sm);
    background: var(--color-invert-bg);
    color: var(--color-invert-text);
    font: 500 var(--text-xs) / 1.3 var(--font-text);
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    translate: -50% 4px;
    transition: opacity var(--dur-fast) var(--ease-ui), translate var(--dur-fast) var(--ease-ui);
    transition-delay: 0ms;
  }
  .tip[data-side="top"] { inset-block-end: calc(100% + 0.45rem); }
  .tip[data-side="bottom"] { inset-block-start: calc(100% + 0.45rem); translate: -50% -4px; }
  .tip-wrap:hover .tip, .tip-wrap:focus-within .tip { opacity: 1; translate: -50% 0; transition-delay: 350ms; }
  .tip-wrap:focus-within .tip { transition-delay: 0ms; }
}
</style>
