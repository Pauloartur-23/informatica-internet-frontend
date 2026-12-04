<script setup lang="ts">
/**
 * Tela de carregamento: um caderninho com o § da marca e linhas sendo escritas.
 * Cobre a troca de página; some com um fade curto. Com "reduzir movimento", as linhas ficam paradas.
 */
import { site } from '@/config/site'
import { carregando, textoCarregando } from '@/composables/carregandoPagina'
</script>

<template>
  <Transition name="loader">
    <div v-if="carregando" class="loader" role="status" aria-live="polite">
      <div class="loader-centro">
        <div class="caderno" aria-hidden="true">
          <span class="caderno-sinal serif">§</span>
          <i /><i /><i /><i />
        </div>
        <p class="loader-nome">{{ site.name }}</p>
        <p class="label loader-texto">
          <span v-if="textoCarregando">Abrindo {{ textoCarregando.toLowerCase() }}</span>
          <span v-else>Carregando</span>
        </p>
        <span class="loader-barra" aria-hidden="true"><b /></span>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
@layer components {
  .loader {
    position: fixed;
    inset: 0;
    z-index: var(--z-top);
    display: grid;
    place-items: center;
    background:
      radial-gradient(60rem 30rem at 50% 38%, color-mix(in oklab, var(--color-accent) 12%, transparent), transparent 70%),
      var(--color-bg);
  }
  .loader-centro { display: grid; justify-items: center; gap: var(--space-3); }

  .caderno {
    position: relative;
    display: grid;
    align-content: center;
    gap: 0.55rem;
    inline-size: 4.5rem;
    block-size: 5.6rem;
    margin-block-end: var(--space-3);
    padding: 1.4rem 0.8rem 0.8rem 1.1rem;
    border: var(--line);
    border-radius: 0.4rem 0.9rem 0.9rem 0.4rem;
    background: var(--color-surface);
    box-shadow: inset 0.3rem 0 0 color-mix(in oklab, var(--color-accent) 70%, transparent), 0 1.5rem 3rem -1.5rem rgb(0 0 0 / 0.6);
    animation: flutua 2.4s var(--ease-soft) infinite alternate;
  }
  .caderno-sinal {
    position: absolute;
    inset-block-start: 0.2rem;
    inset-inline-end: 0.55rem;
    color: var(--color-accent);
    font-size: 1.35rem;
    font-style: italic;
    line-height: 1;
  }
  .caderno i {
    display: block;
    block-size: 3px;
    border-radius: 2px;
    background: var(--color-text-muted);
    transform-origin: left;
    animation: escreve 1.6s var(--ease-soft) infinite;
  }
  .caderno i:nth-of-type(2) { animation-delay: 0.15s; inline-size: 85%; }
  .caderno i:nth-of-type(3) { animation-delay: 0.3s; }
  .caderno i:nth-of-type(4) { animation-delay: 0.45s; inline-size: 60%; background: var(--color-accent); }

  .loader-nome { font: 800 var(--text-lg) / 1 var(--font-display); letter-spacing: -0.03em; }
  .loader-texto { color: var(--color-text-muted); }
  .loader-barra {
    position: relative;
    overflow: hidden;
    inline-size: 9rem;
    block-size: 2px;
    margin-block-start: var(--space-2);
    border-radius: 2px;
    background: var(--color-line);
  }
  .loader-barra b {
    position: absolute;
    inset-block: 0;
    inline-size: 40%;
    border-radius: inherit;
    background: var(--color-accent);
    animation: corre 1.1s var(--ease-ui) infinite;
  }

  @keyframes escreve {
    0% { transform: scaleX(0); opacity: 0.4; }
    45%, 80% { transform: scaleX(1); opacity: 1; }
    100% { transform: scaleX(1); opacity: 0; }
  }
  @keyframes flutua { to { translate: 0 -4px; rotate: -2deg; } }
  @keyframes corre { from { translate: -100% 0; } to { translate: 250% 0; } }

  .loader-enter-active { transition: opacity 0.18s var(--ease-ui); }
  .loader-leave-active { transition: opacity 0.32s var(--ease-ui); }
  .loader-enter-from, .loader-leave-to { opacity: 0; }

  @media (prefers-reduced-motion: reduce) {
    .caderno, .caderno i, .loader-barra b { animation: none; }
    .loader-barra b { inline-size: 100%; }
  }
}
</style>
