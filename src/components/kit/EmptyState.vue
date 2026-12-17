<script setup lang="ts">
/** Estado vazio com ilustração em traço, o que falta e a próxima ação (slot default). */
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'
withDefaults(defineProps<{ title: string; text?: string; icon?: IconName; compact?: boolean }>(), { icon: 'inbox' })
</script>

<template>
  <div class="empty" :data-compact="compact || undefined">
    <!-- Ilustração em traço: folhas empilhadas com o ícone do assunto por cima. Compacto fica só com o ícone. -->
    <span v-if="compact" class="mark" aria-hidden="true"><AppIcon :name="icon" /></span>
    <span v-else class="ilustra" aria-hidden="true">
      <svg viewBox="0 0 240 150" class="ilustra-svg">
        <g class="folha folha-3"><rect x="70" y="22" width="110" height="112" rx="6" /></g>
        <g class="folha folha-2"><rect x="62" y="26" width="110" height="112" rx="6" /><path d="M80 52h60M80 64h74M80 76h48" /></g>
        <g class="folha folha-1">
          <rect x="54" y="30" width="110" height="112" rx="6" />
          <path d="M72 58h56M72 72h72M72 86h64M72 100h40" />
          <rect x="72" y="114" width="28" height="8" rx="2" class="chip" />
        </g>
        <circle cx="198" cy="34" r="5" class="ponto" />
        <circle cx="34" cy="108" r="3.5" class="ponto ponto-2" />
        <path d="M24 46l8 8M32 46l-8 8" class="cruz" />
        <path d="M206 112h18M215 103v18" class="cruz" />
      </svg>
      <span class="ilustra-icone"><AppIcon :name="icon" /></span>
    </span>
    <h3 class="title">{{ title }}</h3>
    <p v-if="text" class="text">{{ text }}</p>
    <div v-if="$slots.default" class="actions"><slot /></div>
  </div>
</template>

<style scoped>
@layer components {
  .empty { display: grid; justify-items: center; gap: var(--space-3); padding: var(--space-16) var(--space-6); text-align: center; }
  .empty[data-compact] { padding: var(--space-8) var(--space-4); }
  .mark {
    display: grid;
    place-items: center;
    inline-size: 3.5rem;
    aspect-ratio: 1;
    margin-block-end: var(--space-2);
    border: 1px dashed var(--color-line);
    border-radius: var(--radius-md);
    color: var(--color-accent-text);
    font-size: 1.4rem;
  }
  .ilustra { position: relative; display: block; inline-size: min(15rem, 70vw); margin-block-end: var(--space-2); }
  .ilustra-svg { display: block; inline-size: 100%; block-size: auto; fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .folha rect { fill: var(--color-surface); stroke: var(--color-line); stroke-width: 1.5; }
  .folha path { stroke: color-mix(in srgb, var(--color-text) 18%, transparent); stroke-width: 3; }
  .folha-3 { transform: rotate(7deg); transform-origin: 125px 80px; }
  .folha-2 { transform: rotate(-4deg); transform-origin: 117px 82px; }
  .folha-1 rect:first-child { fill: var(--color-surface-2); stroke: color-mix(in srgb, var(--color-accent) 45%, var(--color-line)); }
  .chip { fill: color-mix(in srgb, var(--color-accent) 30%, transparent); stroke: none; }
  .ponto { fill: var(--color-accent); stroke: none; }
  .ponto-2 { fill: oklch(70% 0.15 45); }
  .cruz { stroke: color-mix(in srgb, var(--color-text) 30%, transparent); stroke-width: 2; }
  .ilustra-icone {
    position: absolute; inset-block-start: 2%; inset-inline-start: 62%; display: grid; place-items: center;
    inline-size: 3.25rem; aspect-ratio: 1; border-radius: var(--radius-md); background: var(--color-accent); color: var(--color-on-accent); font-size: 1.35rem;
    box-shadow: 0 6px 16px -8px color-mix(in srgb, var(--color-accent) 80%, transparent);
  }
  @media (prefers-reduced-motion: no-preference) {
    .ilustra-icone { animation: flutua 5s var(--ease-soft) infinite alternate; }
    @keyframes flutua { to { translate: 0 -5px; } }
  }
  .title { font-size: var(--text-lg); letter-spacing: -0.02em; }
  .text { max-inline-size: 38ch; color: var(--color-text-muted); font-size: var(--text-sm); }
  .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); margin-block-start: var(--space-2); }
}
</style>
