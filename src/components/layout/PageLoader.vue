<script setup lang="ts">
/**
 * Carregamento entre páginas: uma linha fina no topo que avança enquanto a página abre.
 * Não cobre a tela (a página anterior continua visível) e some sozinha. Leitores de tela ouvem "Carregando".
 */
import { carregando, textoCarregando } from '@/composables/carregandoPagina'
</script>

<template>
  <Transition name="barra">
    <div v-if="carregando" class="barra-topo" role="status" aria-live="polite">
      <span class="visually-hidden">{{ textoCarregando ? `Abrindo ${textoCarregando.toLowerCase()}` : 'Carregando' }}</span>
      <b aria-hidden="true" />
    </div>
  </Transition>
</template>

<style scoped>
@layer components {
  .barra-topo { position: fixed; inset: 0 0 auto; z-index: var(--z-top); block-size: 3px; pointer-events: none; overflow: hidden; }
  .barra-topo b {
    display: block; block-size: 100%; inline-size: 100%; background: var(--color-accent); transform-origin: left;
    animation: avanca 2.4s cubic-bezier(0.1, 0.7, 0.2, 1) forwards;
  }
  @keyframes avanca { from { transform: scaleX(0.05); } to { transform: scaleX(0.9); } }
  .barra-leave-active { transition: opacity 0.3s var(--ease-ui) 0.1s; }
  .barra-leave-active b { animation: none; transform: scaleX(1); transition: transform 0.2s var(--ease-ui); }
  .barra-leave-to { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .barra-topo b { animation: none; transform: scaleX(0.6); } }
}
</style>
