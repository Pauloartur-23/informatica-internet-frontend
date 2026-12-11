<script setup lang="ts">
/**
 * Layout das telas de acesso (entrar, cadastro, senha).
 * À esquerda o formulário, direto no fundo escuro do site. À direita o lado azul (o mesmo do convite do
 * rodapé, com as linhas clarinhas), separado do escuro por uma curva em S. No azul: desenho grande e,
 * embaixo, um título curto com três pontos numerados.
 * Entrar e Criar conta têm um seletor no topo: trocar de aba só troca o formulário, o texto e o desenho.
 */
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { site } from '@/config/site'
import { ilustracoesAuth } from '@/data/desenhos'

const route = useRoute()
const visual = computed(() => ({ kicker: 'Sala de aula', title: site.name, foto: 'auth-entrar', ...route.meta.authVisual }))
const desenho = computed(() => ilustracoesAuth[visual.value.foto] ?? ilustracoesAuth['auth-entrar']!)
const abas = computed(() => (['/entrar', '/cadastro'].includes(route.path) ? [{ to: '/entrar', label: 'Entrar' }, { to: '/cadastro', label: 'Criar conta' }] : []))
</script>

<template>
  <div class="auth">
    <aside class="auth-visual" aria-hidden="true">
      <!-- Contorno claro que acompanha a curva em S -->
      <svg class="visual-curva" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M17 0 C5 18 5 36 11 50 C17 64 15 84 4 100" />
      </svg>
      <div class="visual-inner">
        <div class="visual-palco">
          <Transition name="desenho" mode="out-in">
            <img :key="desenho.src" class="visual-desenho" :src="desenho.src" :width="desenho.width" :height="desenho.height" alt="" decoding="async" />
          </Transition>
        </div>
        <Transition name="texto" mode="out-in">
          <div :key="route.path" class="visual-text">
            <p class="visual-kicker">{{ visual.kicker }}</p>
            <p class="visual-title">{{ visual.title }}</p>
            <ol v-if="visual.pontos" class="visual-pontos">
              <li v-for="p in visual.pontos" :key="p.n">
                <span class="ponto-n">{{ p.n }}</span>
                <strong>{{ p.titulo }}</strong>
                <span class="ponto-texto">{{ p.texto }}</span>
              </li>
            </ol>
          </div>
        </Transition>
      </div>
    </aside>

    <section class="auth-panel">
      <div class="auth-content">
        <nav v-if="abas.length" class="auth-abas" aria-label="Acesso">
          <RouterLink v-for="a in abas" :key="a.to" :to="{ path: a.to, query: route.query }" class="auth-aba" :aria-current="route.path === a.to ? 'page' : undefined">{{ a.label }}</RouterLink>
          <span class="auth-aba-marca" :data-pos="route.path === '/cadastro' ? 'dir' : 'esq'" aria-hidden="true" />
        </nav>
        <RouterView v-slot="{ Component }">
          <Transition name="auth-swap" mode="out-in">
            <component :is="Component" :key="route.path" />
          </Transition>
        </RouterView>
      </div>
    </section>
  </div>
</template>

<style scoped>
@layer components {
  .auth {
    --form: 50%;
    --azul: linear-gradient(135deg, oklch(72% 0.18 250), oklch(56% 0.23 264));
    --tinta: oklch(15% 0.04 264);
    /* Curva em S (no computador, na borda esquerda do azul) e onda (no celular, embaixo do azul) */
    --curva-s: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M17 0 C5 18 5 36 11 50 C17 64 15 84 4 100 L100 100 L100 0 Z'/%3E%3C/svg%3E");
    --onda: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'%3E%3Cpath d='M0 0 L100 0 L100 88 C80 100 62 100 50 92 C36 83 18 84 0 96 Z'/%3E%3C/svg%3E");
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr;
    min-block-size: 100dvh;
    background: var(--color-bg);
  }

  /* Lado azul. No celular fica no topo, terminando numa onda. */
  .auth-visual {
    position: relative; isolation: isolate; overflow: clip;
    padding: calc(var(--header-h) + var(--space-2)) var(--gutter) var(--space-12);
    background: var(--azul); color: var(--tinta);
    mask: var(--onda) 0 0 / 100% 100% no-repeat;
    animation: azul-entra 0.9s var(--ease-soft) both;
  }
  /* Mesmas linhas clarinhas do convite azul do rodapé */
  .auth-visual::before {
    content: ""; position: absolute; inset: 0; z-index: -1; opacity: 0.35; pointer-events: none;
    background: repeating-linear-gradient(180deg, transparent 0 2.1rem, oklch(100% 0 0 / 0.35) 2.1rem calc(2.1rem + 1px));
    mask-image: linear-gradient(90deg, transparent 30%, #000);
  }
  /* Luz suave atrás do desenho */
  .auth-visual::after {
    content: ""; position: absolute; z-index: -1; inset: 8% 6% 30% 22%; pointer-events: none;
    background: radial-gradient(closest-side, oklch(88% 0.1 240 / 0.5), transparent);
  }
  .visual-curva { display: none; }
  .visual-inner { display: grid; gap: var(--space-4); }
  .visual-palco { display: grid; justify-items: center; }
  .visual-desenho { inline-size: min(100%, 20rem); block-size: auto; max-block-size: 15rem; object-fit: contain; filter: drop-shadow(0 26px 34px oklch(25% 0.14 264 / 0.45)); }
  .visual-text { display: none; }

  /* Formulário direto no fundo, sem cartão */
  .auth-panel { position: relative; display: grid; align-items: center; padding: var(--space-8) var(--gutter) var(--space-16); }
  .auth-content { inline-size: min(100%, 26rem); margin-inline: auto; }

  @media (width >= 64rem) {
    .auth { display: block; }
    .auth-visual {
      position: absolute; inset-block: 0; inset-inline: calc(var(--form) - 6%) 0;
      display: grid; padding: var(--header-h) var(--gutter) var(--space-8) 10%;
      mask: var(--curva-s) 0 0 / 100% 100% no-repeat;
      animation-name: azul-entra-lado;
    }
    .visual-curva {
      display: block; position: absolute; inset: 0; inline-size: 100%; block-size: 100%; pointer-events: none;
      fill: none; stroke: oklch(100% 0 0 / 0.6); stroke-width: 1.5; translate: 2.2% 0;
    }
    .visual-curva path { vector-effect: non-scaling-stroke; }
    .visual-curva { animation: curva-aparece 1.2s var(--ease-soft) 0.5s both; }
    .visual-inner { grid-template-rows: minmax(0, 1fr) auto; gap: var(--space-6); max-inline-size: 48rem; inline-size: 100%; justify-self: center; }
    .visual-palco { position: relative; min-block-size: 0; }
    .visual-desenho {
      position: absolute; inset: 0; inline-size: 100%; block-size: 100%; max-block-size: none;
      object-fit: contain; object-position: center bottom;
    }
    .visual-text { display: grid; gap: var(--space-2); }
    .visual-kicker { font: 600 var(--text-xs) / 1.4 var(--font-mono); letter-spacing: 0.14em; text-transform: uppercase; color: oklch(22% 0.06 264 / 0.75); }
    .visual-title { font: 800 clamp(2rem, 1rem + 2vw, 3.1rem) / 0.95 var(--font-display); letter-spacing: -0.04em; text-wrap: balance; }
    .visual-pontos {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-6);
      margin: var(--space-4) 0 0; padding: 0; list-style: none;
    }
    .visual-pontos li { display: grid; gap: var(--space-1); align-content: start; padding-block-start: var(--space-3); border-block-start: 2px solid oklch(15% 0.04 264 / 0.85); }
    .ponto-n { font: 600 var(--text-xs) / 1 var(--font-mono); letter-spacing: 0.1em; color: oklch(22% 0.06 264 / 0.7); }
    .visual-pontos strong { font: 700 var(--text-base) / 1.15 var(--font-display); letter-spacing: -0.01em; }
    .ponto-texto { font-size: var(--text-sm); line-height: 1.35; color: oklch(20% 0.05 264 / 0.85); }

    .auth-panel { position: absolute; inset-block: 0; inset-inline: 0 calc(100% - var(--form)); padding: calc(var(--header-h) + var(--space-2)) var(--gutter) var(--space-6); }
    .auth-content { inline-size: min(100%, 27rem); }
  }

  @keyframes azul-entra { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
  @keyframes azul-entra-lado { from { translate: 10% 0; opacity: 0; } to { translate: 0 0; opacity: 1; } }
  @keyframes curva-aparece { from { opacity: 0; translate: 6% 0; } }

  /* Seletor Entrar | Criar conta */
  .auth-abas { position: relative; display: grid; grid-template-columns: 1fr 1fr; margin-block-end: var(--space-5, 1.25rem); border-block-end: 1px solid var(--color-line); }
  .auth-aba { padding: var(--space-3) 0; text-align: center; font: 600 var(--text-base) / 1.2 var(--font-display); color: var(--color-text-muted); text-decoration: none; transition: color var(--dur-fast) var(--ease-ui); }
  .auth-aba[aria-current="page"] { color: var(--color-text); }
  @media (hover: hover) { .auth-aba:hover { color: var(--color-text); } }
  .auth-aba-marca { position: absolute; inset-block-end: -1px; inset-inline-start: 0; inline-size: 50%; block-size: 3px; border-radius: 3px; background: var(--color-accent); transition: translate 0.55s cubic-bezier(0.34, 1.4, 0.5, 1); }
  .auth-aba-marca[data-pos="dir"] { translate: 100% 0; }

  .desenho-enter-active { transition: opacity 0.45s ease, scale 0.7s cubic-bezier(0.34, 1.3, 0.5, 1), translate 0.7s var(--ease-soft); }
  .desenho-leave-active { transition: opacity 0.2s ease, scale 0.2s ease; }
  .desenho-enter-from { opacity: 0; scale: 0.9; translate: 0 24px; }
  .desenho-leave-to { opacity: 0; scale: 0.96; }

  .texto-enter-active { transition: opacity 0.35s ease 0.1s, translate 0.5s var(--ease-soft) 0.1s; }
  .texto-leave-active { transition: opacity 0.18s ease, translate 0.18s ease; }
  .texto-enter-from { opacity: 0; translate: 0 18px; }
  .texto-leave-to { opacity: 0; translate: 0 -10px; }

  .auth-swap-leave-active { transition: opacity 0.18s ease, translate 0.18s ease; }
  .auth-swap-enter-active { transition: opacity 0.3s ease, translate 0.45s var(--ease-soft); }
  .auth-swap-enter-from { opacity: 0; translate: 16px 0; }
  .auth-swap-leave-to { opacity: 0; translate: -10px 0; }

  @media (prefers-reduced-motion: reduce) {
    .auth-visual, .visual-curva { animation: none; }
    .auth-aba-marca { transition: none; }
  }
}
</style>
