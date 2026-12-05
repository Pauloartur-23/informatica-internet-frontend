<script setup lang="ts">
/**
 * Ícones de traço (24×24, 1.75px), desenhados à mão para o template: sem emoji, sem dependência.
 * Uso: <AppIcon name="search" />. Decorativo por padrão; passe label para ícone sozinho com sentido.
 */
import { computed } from 'vue'
import { icons, type IconName } from './icons'

const props = defineProps<{ name: IconName; label?: string; size?: string }>()
const d = computed(() => icons[props.name])
</script>

<template>
  <svg
    class="icon"
    viewBox="0 0 24 24"
    :style="size ? { inlineSize: size } : undefined"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path v-for="(p, i) in d" :key="i" :d="p" />
  </svg>
</template>

<style scoped>
@layer components {
  .icon { inline-size: 1.15em; aspect-ratio: 1; flex: none; }
}
</style>
