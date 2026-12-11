<script setup lang="ts">
/** Campo de busca com ícone e botão de limpar. v-model com o texto. */
import AppIcon from './AppIcon.vue'
withDefaults(defineProps<{ label?: string; placeholder?: string }>(), { label: 'Buscar', placeholder: 'Buscar…' })
const model = defineModel<string>({ default: '' })
</script>

<template>
  <label class="search-field">
    <span class="visually-hidden">{{ label }}</span>
    <AppIcon name="search" class="ic" />
    <input v-model="model" type="search" class="ui-input" :placeholder="placeholder" />
    <button v-if="model" type="button" class="clear" aria-label="Limpar busca" @click="model = ''"><AppIcon name="x" /></button>
  </label>
</template>

<style scoped>
@layer components {
  .search-field { position: relative; display: block; min-inline-size: min(100%, 16rem); flex: 1; }
  .ic { position: absolute; inset: 50% auto auto var(--space-3); translate: 0 -50%; color: var(--color-text-muted); pointer-events: none; }
  .ui-input { padding-inline: 2.3rem 2.3rem; }
  .ui-input::-webkit-search-cancel-button { display: none; }
  .clear { position: absolute; inset: 50% var(--space-2) auto auto; translate: 0 -50%; display: grid; place-items: center; inline-size: 1.6rem; aspect-ratio: 1; border-radius: var(--radius-sm); color: var(--color-text-muted); }
}
</style>
