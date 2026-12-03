<script setup lang="ts">
/** Painel lateral (detalhes, filtros avançados, formulários longos). Mesma API do UiModal + side. */
import DialogShell from './DialogShell.vue'
defineProps<{ title: string; description?: string; side?: 'left' | 'right'; size?: 'md' | 'lg' }>()
const open = defineModel<boolean>({ default: false })
</script>

<template>
  <DialogShell v-model="open" kind="drawer" :title="title" :description="description" :side="side" :size="size">
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </DialogShell>
</template>
