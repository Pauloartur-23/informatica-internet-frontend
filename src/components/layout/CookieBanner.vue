<script setup lang="ts">
/**
 * Aviso de cookies: aparece na primeira visita, embaixo, sem bloquear a página.
 * "Aceitar todos" ou "Só os necessários"; a escolha fica guardada e pode ser mudada pelo rodapé.
 */
import { RouterLink } from 'vue-router'
import { useCookies } from '@/composables/useCookies'

const { aberto, escolha, aceitarTodos, soNecessarios } = useCookies()
</script>

<template>
  <Transition name="cookies">
    <section v-if="aberto" class="cookies" role="region" aria-labelledby="cookies-titulo">
      <span class="cookies-ico" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3.5-3A3 3 0 0 1 14 5.5 3 3 0 0 1 12 3Z" /><circle cx="8.5" cy="10" r="1" /><circle cx="10" cy="15.5" r="1" /><circle cx="15" cy="14" r="1" /></svg>
      </span>
      <div class="cookies-texto">
        <h2 id="cookies-titulo" class="cookies-titulo">A gente usa cookies</h2>
        <p>
          Os necessários mantêm você conectado e lembram suas escolhas. Os opcionais servem para medir o uso e
          melhorar o site. Veja a <RouterLink to="/privacidade#cookies">Política de privacidade</RouterLink>
          e os <RouterLink to="/termos">Termos de uso</RouterLink>.
        </p>
      </div>
      <div class="cookies-acoes">
        <button type="button" class="cookies-btn cookies-btn--linha" @click="soNecessarios">Só os necessários</button>
        <button type="button" class="cookies-btn" @click="aceitarTodos">Aceitar todos</button>
      </div>
      <p v-if="escolha" class="cookies-atual">Sua escolha atual: {{ escolha === 'todos' ? 'todos os cookies' : 'só os necessários' }}.</p>
    </section>
  </Transition>
</template>

<style scoped>
@layer components {
  .cookies {
    position: fixed; z-index: 90; inset: auto var(--gutter) var(--gutter) auto;
    display: grid; grid-template-columns: auto 1fr; gap: var(--space-3) var(--space-4);
    inline-size: min(calc(100% - 2 * var(--gutter)), 34rem);
    padding: var(--space-6); border: 1px solid var(--color-line); border-radius: var(--radius-lg);
    background: color-mix(in srgb, var(--color-surface) 96%, transparent); color: var(--color-text);
    box-shadow: 0 30px 70px -30px oklch(0% 0 0 / 0.7); backdrop-filter: blur(12px);
  }
  .cookies-ico { display: grid; place-items: center; inline-size: 2.6rem; aspect-ratio: 1; border-radius: var(--radius-md); background: color-mix(in srgb, var(--color-accent) 18%, transparent); color: var(--color-accent-text); }
  .cookies-ico svg { inline-size: 1.4rem; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; }
  .cookies-ico circle { fill: currentColor; stroke: none; }
  .cookies-texto { display: grid; gap: var(--space-2); }
  .cookies-titulo { font: 700 var(--text-lg) / 1.15 var(--font-display); letter-spacing: -0.02em; }
  .cookies-texto p { color: var(--color-text-muted); font-size: var(--text-sm); line-height: 1.5; }
  .cookies-texto a { color: var(--color-accent-text); text-decoration: underline; text-underline-offset: 2px; }
  .cookies-acoes { grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--space-2); }
  .cookies-btn {
    min-block-size: 2.75rem; padding: 0 var(--space-6); border: 1px solid var(--color-accent); border-radius: var(--radius-sm);
    background: var(--color-accent); color: var(--color-on-accent); font: 700 var(--text-sm) / 1 var(--font-text); cursor: pointer;
    transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui);
  }
  .cookies-btn--linha { background: transparent; color: var(--color-text); border-color: var(--color-line); }
  @media (hover: hover) {
    .cookies-btn:hover { background: var(--color-accent-hover); }
    .cookies-btn--linha:hover { background: var(--color-surface-2); }
  }
  .cookies-btn:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .cookies-atual { grid-column: 1 / -1; color: var(--color-text-muted); font-size: var(--text-xs); text-align: end; }
  @media (width < 30rem) {
    .cookies { grid-template-columns: 1fr; padding: var(--space-4); }
    .cookies-ico { display: none; }
    .cookies-btn { flex: 1 1 auto; }
  }

  .cookies-enter-active { transition: opacity 0.35s var(--ease-ui), translate 0.5s var(--ease-soft); }
  .cookies-leave-active { transition: opacity 0.2s var(--ease-ui), translate 0.25s var(--ease-ui); }
  .cookies-enter-from, .cookies-leave-to { opacity: 0; translate: 0 16px; }
  @media (prefers-reduced-motion: reduce) { .cookies-enter-active, .cookies-leave-active { transition: opacity 0.2s; } .cookies-enter-from, .cookies-leave-to { translate: 0 0; } }
}
</style>
