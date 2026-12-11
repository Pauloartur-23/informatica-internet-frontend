<script setup lang="ts">
/** Interruptor acessível (role="switch"). Use com v-model. */
defineProps<{ label: string; description?: string; hideLabel?: boolean; disabled?: boolean }>()
const model = defineModel<boolean>({ default: false })
</script>

<template>
  <label class="switch" :data-hide="hideLabel || undefined">
    <span class="texts">
      <span class="label-text" :class="{ 'visually-hidden': hideLabel }">{{ label }}</span>
      <span v-if="description" class="desc">{{ description }}</span>
    </span>
    <button type="button" role="switch" class="track" :aria-checked="model" :disabled="disabled" @click="model = !model">
      <span class="thumb" />
    </button>
  </label>
</template>

<style scoped>
@layer components {
  .switch { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); cursor: pointer; }
  .switch[data-hide] { display: inline-flex; }
  .texts { display: grid; gap: 0.15rem; }
  .label-text { font-size: var(--text-sm); font-weight: 600; }
  .desc { color: var(--color-text-muted); font-size: var(--text-xs); }
  .track {
    position: relative;
    flex: none;
    inline-size: 2.6rem;
    block-size: 1.5rem;
    border: var(--line);
    border-radius: var(--radius-full);
    background: var(--color-surface-2);
    transition: background-color var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui);
  }
  .track[aria-checked="true"] { border-color: var(--color-accent); background: var(--color-accent); }
  .track[disabled] { opacity: 0.5; cursor: not-allowed; }
  .thumb {
    position: absolute;
    inset: 2px auto 2px 2px;
    aspect-ratio: 1;
    border-radius: var(--radius-full);
    background: var(--color-text);
    transition: translate var(--dur-base) var(--ease-soft), background-color var(--dur-fast);
  }
  .track[aria-checked="true"] .thumb { translate: 1.1rem 0; background: var(--color-on-accent); }
}
</style>
