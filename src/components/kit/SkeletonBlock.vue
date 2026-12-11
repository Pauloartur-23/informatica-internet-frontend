<script setup lang="ts">
/** Bloco de carregamento com brilho que passa. `lines` desenha um parágrafo falso. */
withDefaults(defineProps<{ width?: string; height?: string; lines?: number; round?: boolean }>(), { width: '100%', height: '1rem', lines: 1 })
</script>

<template>
  <span class="sk-group" aria-hidden="true">
    <span v-for="i in lines" :key="i" class="sk" :data-round="round || undefined" :style="{ inlineSize: lines > 1 && i === lines ? '60%' : width, blockSize: height }" />
  </span>
</template>

<style scoped>
@layer components {
  .sk-group { display: grid; gap: 0.5em; inline-size: 100%; }
  .sk {
    display: block;
    border-radius: var(--radius-sm);
    background: linear-gradient(90deg, var(--color-surface-2) 0 40%, color-mix(in oklch, var(--color-surface-2), var(--color-text) 8%) 50%, var(--color-surface-2) 60% 100%) 0 0 / 300% 100%;
    animation: shimmer 1.4s linear infinite;
  }
  .sk[data-round] { border-radius: var(--radius-full); }
  @keyframes shimmer { from { background-position: 100% 0; } to { background-position: 0 0; } }
}
</style>
