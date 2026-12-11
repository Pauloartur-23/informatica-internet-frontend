<script setup lang="ts">
/** Janela de diálogo central. <UiModal v-model="open" title="…"> conteúdo <template #footer>botões</template></UiModal> */
import DialogShell from './DialogShell.vue'
defineProps<{ title: string; description?: string; size?: 'sm' | 'md' | 'lg' }>()
const open = defineModel<boolean>({ default: false })
</script>

<template>
  <DialogShell v-model="open" kind="modal" :title="title" :description="description" :size="size">
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </DialogShell>
</template>
