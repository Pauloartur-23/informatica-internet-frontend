<script setup lang="ts">
/**
 * Layout das telas de acesso (entrar, cadastro, senha).
 * De um lado o formulário, direto no fundo escuro do site; do outro, uma faixa azul (a mesma das
 * faixas da home) com título, desenho e um cartão de exemplo.
 * Ao trocar entre telas de lados diferentes, o azul cobre a tela inteira e recua para o outro lado;
 * o conteúdo troca de lado no meio do caminho, quando está coberto. Só anima clip-path.
 *
 * Cada rota filha diz o lado do formulário em meta.authSide ('left' | 'right') e o texto em meta.authVisual.
 */
import { computed, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { site } from '@/config/site'
import { ilustracoesAuth } from '@/data/desenhos'
import { prefersReducedMotion } from '@/motion/useMotion'

const route = useRoute()
const target = computed(() => route.meta.authSide ?? 'left')
const side = ref(target.value) // lado do formulário, trocado no meio da animação
const anim = ref<'' | 'to-left' | 'to-right'>('')
const visual = computed(() => ({ kicker: 'Sala de aula', title: site.name, foto: 'auth-entrar', ...route.meta.authVisual }))
const desenho = computed(() => ilustracoesAuth[visual.value.foto] ?? ilustracoesAuth['auth-entrar']!)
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
  <div class="auth" :data-side="side">
    <aside class="auth-visual" :data-anim="anim" aria-hidden="true" @animationend="anim = ''">
      <div class="visual-inner">
        <div class="visual-text">
          <p class="visual-kicker">{{ visual.kicker }}</p>
          <p class="visual-title">{{ visual.title }}</p>
        </div>
        <div class="visual-palco">
          <Transition name="desenho" mode="out-in">
            <img :key="desenho.src" class="visual-desenho" :src="desenho.src" :width="desenho.width" :height="desenho.height" alt="" decoding="async" />
          </Transition>
          <div v-if="visual.nota" class="visual-nota">
            <span class="nota-label">{{ visual.nota.label }}</span>
            <strong>{{ visual.nota.titulo }}</strong>
            <span class="nota-texto">{{ visual.nota.texto }}</span>
          </div>
        </div>
      </div>
    </aside>

    <section class="auth-panel">
      <div class="auth-content">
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
  .auth-visual { position: relative; padding: calc(var(--header-h) + var(--space-4)) var(--gutter) var(--space-8); background: var(--azul); color: var(--tinta); overflow: clip; }
  .visual-inner { display: grid; gap: var(--space-4); }
  .visual-text { display: grid; gap: var(--space-2); }
  .visual-kicker { font: 600 var(--text-xs) / 1.4 var(--font-mono); letter-spacing: 0.14em; text-transform: uppercase; color: oklch(22% 0.06 264 / 0.8); }
  .visual-title { font: 800 clamp(2rem, 1.2rem + 3vw, 2.8rem) / 0.95 var(--font-display); letter-spacing: -0.04em; text-wrap: balance; }
  .visual-palco { position: relative; display: grid; justify-items: center; }
  .visual-desenho { inline-size: min(100%, 22rem); block-size: auto; max-block-size: 13rem; object-fit: contain; filter: drop-shadow(0 18px 26px oklch(25% 0.12 264 / 0.45)); animation: flutuar 7s ease-in-out infinite; }
  .visual-nota { display: none; }

  /* Formulário direto no fundo, sem cartão */
  .auth-panel { position: relative; display: grid; align-items: center; padding: var(--space-12) var(--gutter) var(--space-16); }
  .auth-content { inline-size: min(100%, 26rem); margin-inline: auto; }

  @media (width >= 64rem) {
    .auth { display: block; }
    /* O azul cobre a tela toda e é recortado do lado oposto ao formulário */
    .auth-visual { position: absolute; inset: 0; display: grid; padding: calc(var(--header-h) + var(--space-8)) var(--gutter) var(--space-12); }
    .auth[data-side="left"] .auth-visual { clip-path: inset(0 0 0 var(--form)); }
    .auth[data-side="right"] .auth-visual { clip-path: inset(0 var(--form) 0 0); }
    .visual-inner { align-content: center; gap: var(--space-6); inline-size: calc(100% - var(--form) - var(--gutter)); max-inline-size: 46rem; }
    .auth[data-side="left"] .visual-inner { margin-inline-start: calc(var(--form) + var(--gutter) * 1.5); }
    .auth[data-side="right"] .visual-inner { margin-inline-start: calc(var(--gutter) * 0.5); }
    .visual-title { max-inline-size: 12ch; font-size: clamp(3rem, 1.4rem + 3.6vw, 5.6rem); line-height: 0.9; }
    .visual-desenho { inline-size: min(100%, 38rem); max-block-size: 42vh; }
    .visual-nota {
      position: relative; z-index: 1; justify-self: start; margin-block-start: calc(var(--space-6) * -1); display: grid; gap: var(--space-1); max-inline-size: 22rem;
      padding: var(--space-4) var(--space-6); border-radius: var(--radius-md);
      background: oklch(16% 0.03 264); color: oklch(96% 0.01 255);
      box-shadow: 0 30px 50px -24px oklch(15% 0.1 264 / 0.7);
      rotate: -2deg; animation: flutuar 6s ease-in-out 0.8s infinite;
    }
    .nota-label { font: 600 var(--text-xs) / 1.4 var(--font-mono); letter-spacing: 0.12em; text-transform: uppercase; color: oklch(78% 0.13 252); }
    .visual-nota strong { font: 700 var(--text-lg) / 1.15 var(--font-display); letter-spacing: -0.02em; }
    .nota-texto { color: oklch(85% 0.02 255 / 0.8); font-size: var(--text-sm); }

    .auth-panel { position: absolute; inset: 0; padding: calc(var(--header-h) + var(--space-8)) var(--gutter) var(--space-12); }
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
  @keyframes flutuar { 50% { translate: 0 -10px; } }

  .desenho-enter-active { transition: opacity 0.4s ease, scale 0.6s var(--ease-soft); }
  .desenho-leave-active { transition: opacity 0.2s ease; }
  .desenho-enter-from { opacity: 0; scale: 0.94; }
  .desenho-leave-to { opacity: 0; }

  /* Formulário: sai rápido, entra depois que o azul recuou */
  .auth-swap-leave-active { transition: opacity 0.2s ease, translate 0.2s ease; }
  .auth-swap-enter-active { transition: opacity 0.35s ease 0.3s, translate 0.45s var(--ease-soft) 0.3s; }
  .auth-swap-enter-from { opacity: 0; translate: 0 14px; }
  .auth-swap-leave-to { opacity: 0; translate: 0 -10px; }

  @media (prefers-reduced-motion: reduce) { .visual-desenho, .visual-nota { animation: none; } }
}
</style>
