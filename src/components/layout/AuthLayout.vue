<script setup lang="ts">
/**
 * Layout das telas de acesso (entrar, cadastro, senha).
 * De um lado o formulário, direto no fundo escuro do site; do outro, uma faixa azul (a mesma das
 * faixas da home) com título, desenho parado e três pontos curtos. Entrar e Criar conta têm um seletor no topo.
 * Ao trocar entre telas de lados diferentes, o azul cobre a tela inteira e recua para o outro lado;
 * o conteúdo troca de lado no meio do caminho, quando está coberto. Só anima clip-path.
 *
 * Cada rota filha diz o lado do formulário em meta.authSide ('left' | 'right') e o texto em meta.authVisual.
 */
import { computed, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { site } from '@/config/site'
import { ilustracoesAuth } from '@/data/desenhos'
import { prefersReducedMotion } from '@/motion/useMotion'

const route = useRoute()
const target = computed(() => route.meta.authSide ?? 'left')
const side = ref(target.value) // lado do formulário, trocado no meio da animação
const anim = ref<'' | 'to-left' | 'to-right'>('')
const visual = computed(() => ({ kicker: 'Sala de aula', title: site.name, foto: 'auth-entrar', ...route.meta.authVisual }))
const desenho = computed(() => ilustracoesAuth[visual.value.foto] ?? ilustracoesAuth['auth-entrar']!)
const abas = computed(() => (['/entrar', '/cadastro'].includes(route.path) ? [{ to: '/entrar', label: 'Entrar' }, { to: '/cadastro', label: 'Criar conta' }] : []))
const DURATION = 900
let swap = 0

watch(target, (next, prev) => {
  if (next === prev) return
  if (prefersReducedMotion()) return void (side.value = next)
  anim.value = next === 'right' ? 'to-right' : 'to-left'
  clearTimeout(swap)
  swap = window.setTimeout(() => (side.value = next), DURATION / 2)
})
</script>

<template>
  <div class="auth" :data-side="side" :data-trocando="anim ? '' : undefined">
    <aside class="auth-visual" :data-anim="anim" aria-hidden="true" @animationend="anim = ''">
      <div class="visual-inner">
        <Transition name="texto" mode="out-in">
        <div :key="route.path" class="visual-text">
          <p class="visual-kicker">{{ visual.kicker }}</p>
          <p class="visual-title">{{ visual.title }}</p>
          <ul v-if="visual.pontos" class="visual-pontos">
            <li v-for="p in visual.pontos" :key="p">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
              {{ p }}
            </li>
          </ul>
        </div>
        </Transition>
        <div class="visual-palco">
          <Transition name="desenho" mode="out-in">
            <img :key="desenho.src" class="visual-desenho" :src="desenho.src" :width="desenho.width" :height="desenho.height" alt="" decoding="async" />
          </Transition>
        </div>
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
    --form: 46%;
    --azul: linear-gradient(135deg, oklch(72% 0.18 250), oklch(56% 0.23 264));
    --tinta: oklch(15% 0.04 264);
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr;
    min-block-size: 100dvh;
    background: var(--color-bg);
  }

  /* Faixa azul. No celular fica no topo, com o desenho e o título. */
  .auth-visual { position: relative; padding: calc(var(--header-h) + var(--space-4)) var(--gutter) var(--space-8); background: var(--azul); color: var(--tinta); overflow: clip; isolation: isolate; }
  /* Mesmas linhas clarinhas do convite azul do rodapé */
  .auth-visual::before {
    content: ""; position: absolute; inset: 0; z-index: -1; opacity: 0.35; pointer-events: none;
    background: repeating-linear-gradient(180deg, transparent 0 2.1rem, oklch(100% 0 0 / 0.35) 2.1rem calc(2.1rem + 1px));
    mask-image: linear-gradient(90deg, transparent 30%, #000);
  }
  .visual-inner { display: grid; gap: var(--space-6); }
  .visual-text { display: grid; gap: var(--space-3); align-content: start; }
  .visual-kicker { font: 600 var(--text-xs) / 1.4 var(--font-mono); letter-spacing: 0.14em; text-transform: uppercase; color: oklch(22% 0.06 264 / 0.8); }
  .visual-title { font: 800 clamp(2rem, 1.2rem + 3vw, 2.8rem) / 0.95 var(--font-display); letter-spacing: -0.04em; text-wrap: balance; }
  .visual-pontos { display: none; list-style: none; margin: var(--space-4) 0 0; padding: 0; gap: var(--space-3); }
  .visual-pontos li { display: flex; align-items: center; gap: var(--space-3); font: 600 var(--text-base) / 1.35 var(--font-body, inherit); }
  .visual-pontos svg { flex: none; inline-size: 1.75rem; block-size: 1.75rem; padding: 0.3rem; border-radius: var(--radius-full); background: var(--tinta); fill: none; stroke: oklch(80% 0.13 250); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
  .visual-palco { order: -1; display: grid; justify-items: center; align-items: end; }
  .visual-desenho { inline-size: min(100%, 22rem); block-size: auto; max-block-size: 13rem; object-fit: contain; filter: drop-shadow(0 22px 30px oklch(25% 0.12 264 / 0.45)); }

  /* Formulário direto no fundo, sem cartão */
  .auth-panel { position: relative; display: grid; align-items: center; padding: var(--space-12) var(--gutter) var(--space-16); }
  .auth-content { inline-size: min(100%, 26rem); margin-inline: auto; }

  @media (width >= 64rem) {
    .auth { display: block; }
    /* O azul cobre a tela toda e é recortado do lado oposto ao formulário */
    .auth-visual { position: absolute; inset: 0; display: grid; padding: var(--header-h) var(--gutter) var(--space-8); }
    .auth[data-side="left"] .auth-visual { clip-path: inset(0 0 0 var(--form)); }
    .auth[data-side="right"] .auth-visual { clip-path: inset(0 var(--form) 0 0); }
    .visual-inner { grid-template-rows: 1fr auto; align-content: stretch; gap: var(--space-4); inline-size: calc(100% - var(--form) - var(--gutter) * 2); max-inline-size: 46rem; }
    .auth[data-side="left"] .visual-inner { margin-inline-start: calc(var(--form) + var(--gutter) * 1.5); }
    .auth[data-side="right"] .visual-inner { margin-inline-start: calc(var(--gutter) * 0.5); }
    .visual-title { max-inline-size: none; font-size: clamp(2.6rem, 1.2rem + 2.8vw, 4.4rem); line-height: 0.92; }
    .visual-pontos { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-6); margin-block-start: var(--space-2); }
    .visual-pontos li { font-size: var(--text-sm); }
    .visual-pontos svg { inline-size: 1.4rem; block-size: 1.4rem; padding: 0.22rem; }
    .visual-palco { position: relative; min-block-size: 0; }
    .visual-desenho { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; max-block-size: none; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 30px 40px oklch(25% 0.12 264 / 0.4)); }

    .auth-panel { position: absolute; inset: 0; padding: calc(var(--header-h) + var(--space-2)) var(--gutter) var(--space-6); }
    .auth-content { inline-size: min(calc(var(--form) - 2 * var(--gutter)), 27rem); }
    .auth[data-side="left"] .auth-content { margin-inline: calc((var(--form) - min(calc(var(--form) - 2 * var(--gutter)), 27rem)) / 2) 0; }
    .auth[data-side="right"] .auth-content { margin-inline: calc(100% - var(--form) + (var(--form) - min(calc(var(--form) - 2 * var(--gutter)), 27rem)) / 2) 0; }

    .auth-visual[data-anim="to-right"] { animation: azul-para-esquerda 0.9s cubic-bezier(0.7, 0, 0.3, 1); }
    .auth-visual[data-anim="to-left"] { animation: azul-para-direita 0.9s cubic-bezier(0.7, 0, 0.3, 1); }
  }

  /* Formulário vai para a direita: o azul sai da direita, cobre tudo e fica na esquerda */
  @keyframes azul-para-esquerda {
    from { clip-path: inset(0 0 0 var(--form)); }
    50% { clip-path: inset(0 0 0 0); }
    to { clip-path: inset(0 var(--form) 0 0); }
  }
  @keyframes azul-para-direita {
    from { clip-path: inset(0 var(--form) 0 0); }
    50% { clip-path: inset(0 0 0 0); }
    to { clip-path: inset(0 0 0 var(--form)); }
  }

  /* Seletor Entrar | Criar conta */
  .auth-abas { position: relative; display: grid; grid-template-columns: 1fr 1fr; margin-block-end: var(--space-5, 1.25rem); border-block-end: 1px solid var(--color-line); }
  .auth-aba { padding: var(--space-3) 0; text-align: center; font: 600 var(--text-base) / 1.2 var(--font-display); color: var(--color-text-muted); text-decoration: none; transition: color var(--dur-fast) var(--ease-ui); }
  .auth-aba[aria-current="page"] { color: var(--color-text); }
  @media (hover: hover) { .auth-aba:hover { color: var(--color-text); } }
  .auth-aba-marca { position: absolute; inset-block-end: -1px; inset-inline-start: 0; inline-size: 50%; block-size: 3px; border-radius: 3px; background: var(--color-accent); transition: translate 0.5s var(--ease-soft); }
  .auth-aba-marca[data-pos="dir"] { translate: 100% 0; }
  .auth-abas { transition: opacity 0.3s ease 0.2s; }
  @media (width >= 64rem) { .auth[data-trocando] .auth-abas { opacity: 0; transition: opacity 0.15s ease; } }

  .texto-enter-active { transition: opacity 0.35s ease, translate 0.45s var(--ease-soft); }
  .texto-leave-active { transition: opacity 0.18s ease, translate 0.18s ease; }
  .texto-enter-from { opacity: 0; translate: 24px 0; }
  .texto-leave-to { opacity: 0; translate: -16px 0; }
  .desenho-enter-active { transition: opacity 0.4s ease, scale 0.6s var(--ease-soft); }
  .desenho-leave-active { transition: opacity 0.2s ease; }
  .desenho-enter-from { opacity: 0; scale: 0.94; }
  .desenho-leave-to { opacity: 0; }

  /* Formulário: sai rápido, entra depois que o azul recuou */
  .auth-swap-leave-active { transition: opacity 0.2s ease, translate 0.2s ease; }
  .auth-swap-enter-active { transition: opacity 0.3s ease, translate 0.4s var(--ease-soft); }
  .auth-swap-enter-from { opacity: 0; translate: 0 14px; }
  .auth-swap-leave-to { opacity: 0; translate: 0 -10px; }

  @media (prefers-reduced-motion: reduce) { .auth-aba-marca { transition: none; } }
}
</style>
