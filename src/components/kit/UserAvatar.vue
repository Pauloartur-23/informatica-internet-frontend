<script setup lang="ts">
/** Avatar: a foto da pessoa quando ela enviou uma; senão iniciais com cor estável derivada do nome. */
import { computed } from 'vue'
import { initialsOf } from '@/composables/format'

const props = withDefaults(defineProps<{ name: string; foto?: string | null; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; status?: 'online' | 'away' | 'offline' }>(), { size: 'md' })
// Matizes sem verde (o usuário não quer verde em lugar nenhum).
const MATIZES = [255, 285, 320, 350, 20, 45, 70, 230]
const hue = computed(() => MATIZES[[...props.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % MATIZES.length])
</script>

<template>
  <span class="avatar" :data-size="size" :style="{ '--h': hue }" :title="name">
    <img v-if="foto" :src="foto" alt="" class="foto" loading="lazy" decoding="async" />
    <span v-else aria-hidden="true">{{ initialsOf(name) }}</span>
    <span class="visually-hidden">{{ name }}</span>
    <span v-if="status" class="status" :data-status="status" :aria-label="status === 'online' ? 'Online' : status === 'away' ? 'Ausente' : 'Offline'" />
  </span>
</template>

<style scoped>
@layer components {
  .avatar {
    position: relative;
    display: inline-grid;
    place-items: center;
    flex: none;
    inline-size: 2.25rem;
    aspect-ratio: 1;
    border-radius: var(--radius-full);
    background: oklch(42% 0.09 var(--h));
    color: oklch(95% 0.03 var(--h));
    font: 700 0.8rem / 1 var(--font-display);
    letter-spacing: 0;
  }
  :global([data-theme="light"]) .avatar { background: oklch(86% 0.07 var(--h)); color: oklch(30% 0.08 var(--h)); }
  .avatar[data-size="xs"] { inline-size: 1.5rem; font-size: 0.6rem; }
  .avatar[data-size="sm"] { inline-size: 1.85rem; font-size: 0.68rem; }
  .avatar[data-size="lg"] { inline-size: 3.25rem; font-size: 1.05rem; }
  .avatar[data-size="xl"] { inline-size: 5.5rem; font-size: 1.75rem; }
  .foto { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; border-radius: inherit; object-fit: cover; }
  .status { position: absolute; inset: auto -1px -1px auto; inline-size: 30%; aspect-ratio: 1; border: 2px solid var(--color-bg); border-radius: var(--radius-full); background: var(--color-text-muted); }
  .status[data-status="online"] { background: var(--color-success); }
  .status[data-status="away"] { background: var(--color-warning); }
}
</style>
