<script setup lang="ts">
/**
 * Botão do painel (o BaseButton é o do site, maior e com motion de marketing).
 * Com `to` vira RouterLink, com `href` vira <a>. Com `iconOnly`, o label vira aria-label e tooltip.
 */
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

interface Props {
  label: string
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  icon?: IconName
  iconRight?: IconName
  iconOnly?: boolean
  to?: RouteLocationRaw
  href?: string
  type?: 'button' | 'submit'
  loading?: boolean
  disabled?: boolean
  block?: boolean
}
const props = withDefaults(defineProps<Props>(), { variant: 'secondary', size: 'md', type: 'button' })
defineEmits<{ click: [event: MouseEvent] }>()

const tag = computed(() => (props.to ? RouterLink : props.href ? 'a' : 'button'))
// Só o atributo da própria tag (ver nota no BaseButton)
const attrs = computed(() => (props.to ? { to: props.to } : props.href ? { href: props.href } : { type: props.type, disabled: props.disabled || props.loading }))
</script>

<template>
  <component
    :is="tag"
    v-bind="attrs"
    class="ui-btn"
    :data-variant="variant"
    :data-size="size"
    :data-icon-only="iconOnly || undefined"
    :data-block="block || undefined"
    :aria-label="iconOnly ? label : undefined"
    :title="iconOnly ? label : undefined"
    :aria-busy="loading || undefined"
    @click="$emit('click', $event)"
  >
    <span v-if="loading" class="spinner" aria-hidden="true" />
    <AppIcon v-else-if="icon" :name="icon" />
    <span v-if="!iconOnly" class="text">{{ label }}</span>
    <AppIcon v-if="iconRight && !iconOnly" :name="iconRight" />
  </component>
</template>

<style scoped>
@layer components {
  .ui-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-block-size: var(--control-h);
    padding: 0 var(--space-4);
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    font: 600 var(--text-sm) / 1 var(--font-text);
    white-space: nowrap;
    transition: background-color var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui), scale var(--dur-fast) var(--ease-ui);
  }
  .ui-btn:active:not([disabled]) { scale: 0.97; }
  .ui-btn[data-size="sm"] { min-block-size: calc(var(--control-h) - 0.5rem); padding: 0 var(--space-3); font-size: var(--text-xs); }
  .ui-btn[data-icon-only] { padding: 0; aspect-ratio: 1; min-inline-size: var(--control-h); }
  .ui-btn[data-size="sm"][data-icon-only] { min-inline-size: calc(var(--control-h) - 0.5rem); }
  .ui-btn[data-block] { inline-size: 100%; }
  .ui-btn[data-variant="primary"] { background: var(--color-accent); color: var(--color-on-accent); }
  .ui-btn[data-variant="secondary"] { border-color: var(--color-line); background: var(--color-surface); }
  .ui-btn[data-variant="ghost"] { color: var(--color-text-muted); }
  .ui-btn[data-variant="danger"] { border-color: color-mix(in oklch, var(--color-danger) 50%, transparent); color: var(--color-danger); }
  .ui-btn[disabled] { opacity: 0.5; cursor: not-allowed; }
  @media (hover: hover) {
    .ui-btn[data-variant="primary"]:hover:not([disabled]) { background: var(--color-accent-hover); }
    .ui-btn[data-variant="secondary"]:hover:not([disabled]) { border-color: var(--color-text-muted); }
    .ui-btn[data-variant="ghost"]:hover:not([disabled]) { background: var(--color-surface); color: var(--color-text); }
    .ui-btn[data-variant="danger"]:hover:not([disabled]) { background: var(--color-danger); color: var(--color-on-accent); }
  }
  .spinner {
    inline-size: 1em;
    aspect-ratio: 1;
    border: 2px solid currentColor;
    border-inline-end-color: transparent;
    border-radius: var(--radius-full);
    animation: spin 0.7s linear infinite;
  }
  @keyframes spin { to { rotate: 360deg; } }
}
</style>
