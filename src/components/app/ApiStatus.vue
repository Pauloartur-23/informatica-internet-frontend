<script setup lang="ts">
/** Erro de carregamento com "Tentar de novo". Use no topo das telas que buscam dados. */
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'

defineProps<{ error?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="error" class="err" role="alert">
    <AppIcon name="alert" />
    <span>{{ error }}</span>
    <UiButton label="Tentar de novo" size="sm" variant="ghost" icon="refresh" @click="$emit('retry')" />
  </div>
</template>

<style scoped>
@layer components {
  .err { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; padding: var(--space-3) var(--space-4); border: 1px solid color-mix(in oklch, var(--color-danger) 40%, transparent); border-radius: var(--radius-md); background: color-mix(in oklch, var(--color-danger) 8%, transparent); font-size: var(--text-sm); }
  .err > span { flex: 1 1 14rem; }
}
</style>
