<script setup lang="ts">
/**
 * Layout das telas de acesso (entrar, cadastro, senha).
 * Ideia do AuthLayout do Urban Burger: um painel com o formulário e, do outro lado, o visual.
 * Ao trocar entre telas de lados diferentes, o painel cresce até cobrir a tela e encolhe do
 * outro lado. Aqui ele anima só clip-path (não width/margin), e o conteúdo troca de lado no
 * meio do caminho, quando está coberto.
 *
 * Cada rota filha diz o lado em meta.authSide ('left' | 'right') e o texto do visual em meta.authVisual.
 */
import { computed, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { site } from '@/config/site'
import { foto } from '@/data/capas'
import { prefersReducedMotion } from '@/motion/useMotion'

const route = useRoute()
const target = computed(() => route.meta.authSide ?? 'left')
const side = ref(target.value) // lado do conteúdo/visual, trocado no meio da animação
const anim = ref<'' | 'to-left' | 'to-right'>('')
const visual = computed(() => ({ kicker: 'Sala de aula', title: site.name, foto: 'auth-entrar', ...route.meta.authVisual }))
const palavras = computed(() => visual.value.title.split(' '))
const tituloInicio = computed(() => palavras.value.slice(0, -1).join(' '))
const tituloFim = computed(() => palavras.value.at(-1))
const DURATION = 800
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
    <aside class="auth-visual" aria-hidden="true">
      <Transition name="foto" mode="out-in">
        <img :key="visual.foto" class="visual-foto" :src="foto(visual.foto, 1400, '3:4')" alt="" decoding="async" />
      </Transition>
      <div class="visual-veu" />
      <div class="visual-text">
        <p class="label visual-kicker"><span class="visual-sinal">§</span> {{ visual.kicker }}</p>
        <p class="visual-title">
          {{ tituloInicio }} <em class="serif">{{ tituloFim }}</em>
        </p>
        <div v-if="visual.nota" class="visual-nota">
          <span class="label">{{ visual.nota.label }}</span>
          <strong>{{ visual.nota.titulo }}</strong>
          <span class="muted">{{ visual.nota.texto }}</span>
        </div>
      </div>
    </aside>

    <section class="auth-panel" :data-anim="anim" @animationend="anim = ''">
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
    --panel: 46%;
    --rest: calc(100% - var(--panel));
    --round: 1.75rem;
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr;
    min-block-size: 100dvh;
    padding-block-start: var(--header-h);
  }

  /* Visual: foto com véu azul, título e um cartão de exemplo. No celular vira uma faixa no topo. */
  .auth-visual { position: relative; display: grid; align-content: end; min-block-size: 15rem; padding: var(--space-6) var(--gutter); overflow: clip; }
  .auth-visual .visual-nota { display: none; }
  .visual-foto { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
  .visual-veu { position: absolute; inset: 0; background: linear-gradient(to top, oklch(12% 0.03 255 / 0.95), oklch(12% 0.03 255 / 0.2)); }
  .visual-text { position: relative; display: grid; gap: var(--space-2); color: oklch(97% 0.01 255); }
  .visual-kicker { color: oklch(85% 0.08 255); }
  .visual-sinal { font: italic 400 1.4em / 1 var(--font-serif); color: var(--color-accent); }
  .visual-title { font: 800 var(--text-xl) / 0.95 var(--font-display); letter-spacing: -0.04em; }
  .visual-title em { font-weight: 400; color: oklch(80% 0.13 255); }

  .auth-panel {
    position: relative;
    display: grid;
    align-items: center;
    padding: var(--space-12) var(--gutter);
    background: var(--color-surface);
  }
  .auth-content { inline-size: min(100%, 26rem); margin-inline: auto; }

  @media (width >= 64rem) {
    .auth { padding-block-start: 0; }
    .auth-visual .visual-nota { display: grid; }
    .auth-visual {
      position: absolute;
      min-block-size: 0;
      inset: 0;
      display: grid;
      align-content: end;
      padding: calc(var(--header-h) + var(--space-12)) var(--gutter) var(--space-16);
      overflow: clip;
    }
    .auth[data-side="left"] .auth-visual { padding-inline-start: calc(var(--panel) + var(--gutter) * 2); }
    .auth[data-side="right"] .auth-visual { padding-inline-end: calc(var(--panel) + var(--gutter) * 2); }
    .visual-foto { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; filter: saturate(0.8) contrast(1.05); }
    .auth[data-side="left"] .visual-foto { object-position: 70% 50%; }
    .visual-veu {
      position: absolute; inset: 0;
      background:
        linear-gradient(to top, oklch(12% 0.03 255 / 0.95) 0%, oklch(12% 0.03 255 / 0.55) 38%, transparent 70%),
        linear-gradient(135deg, oklch(45% 0.15 255 / 0.35), transparent 60%);
      mix-blend-mode: normal;
    }
    .visual-text { position: relative; display: grid; gap: var(--space-6); justify-items: start; color: oklch(97% 0.01 255); }
    .visual-kicker { display: inline-flex; align-items: center; gap: var(--space-2); color: oklch(85% 0.08 255); }
    .visual-sinal { font: italic 400 1.6em / 1 var(--font-serif); color: var(--color-accent); }
    .visual-title {
      max-inline-size: 11ch;
      font: 800 clamp(3rem, 1.5rem + 4vw, 6.5rem) / 0.9 var(--font-display);
      letter-spacing: var(--tracking-display);
      text-wrap: balance;
    }
    .visual-title em { font-weight: 400; color: oklch(80% 0.13 255); letter-spacing: -0.02em; }
    .visual-nota {
      display: grid; gap: var(--space-1); max-inline-size: 22rem; padding: var(--space-4) var(--space-6);
      border: 1px solid oklch(100% 0 0 / 0.14); border-radius: var(--radius-md);
      background: oklch(15% 0.02 255 / 0.55); backdrop-filter: blur(14px);
    }
    .visual-nota .label { color: oklch(80% 0.13 255); }
    .visual-nota .muted { color: oklch(85% 0.02 255 / 0.75); font-size: var(--text-sm); }
    .foto-enter-active, .foto-leave-active { transition: opacity 0.5s ease; }
    .foto-enter-from, .foto-leave-to { opacity: 0; }

    /* O painel cobre a tela inteira e é recortado no lado certo */
    .auth-panel {
      position: absolute;
      inset: 0;
      padding: calc(var(--header-h) + var(--space-8)) var(--gutter) var(--space-12);
    }
    .auth[data-side="left"] .auth-panel { clip-path: inset(0 var(--rest) 0 0 round 0 var(--round) var(--round) 0); }
    .auth[data-side="right"] .auth-panel { clip-path: inset(0 0 0 var(--rest) round var(--round) 0 0 var(--round)); }
    .auth-content { margin-inline: 0; }
    .auth[data-side="left"] .auth-content { margin-inline-start: calc((var(--panel) - min(var(--panel) - 2 * var(--gutter), 26rem)) / 2); inline-size: min(var(--panel) - 2 * var(--gutter), 26rem); }
    .auth[data-side="right"] .auth-content { margin-inline-start: calc(var(--rest) + (var(--panel) - min(var(--panel) - 2 * var(--gutter), 26rem)) / 2); inline-size: min(var(--panel) - 2 * var(--gutter), 26rem); }

    .auth-panel[data-anim="to-right"] { animation: to-right 0.8s cubic-bezier(0.7, 0, 0.3, 1); }
    .auth-panel[data-anim="to-left"] { animation: to-left 0.8s cubic-bezier(0.7, 0, 0.3, 1); }
  }

  @keyframes to-right {
    from { clip-path: inset(0 var(--rest) 0 0 round 0 var(--round) var(--round) 0); }
    50% { clip-path: inset(0 0 0 0 round 0); }
    to { clip-path: inset(0 0 0 var(--rest) round var(--round) 0 0 var(--round)); }
  }
  @keyframes to-left {
    from { clip-path: inset(0 0 0 var(--rest) round var(--round) 0 0 var(--round)); }
    50% { clip-path: inset(0 0 0 0 round 0); }
    to { clip-path: inset(0 var(--rest) 0 0 round 0 var(--round) var(--round) 0); }
  }

  /* Formulário: sai rápido, entra depois que o painel abriu (tempos do Urban Burger) */
  .auth-swap-leave-active { transition: opacity 0.2s ease, translate 0.2s ease; }
  .auth-swap-enter-active { transition: opacity 0.35s ease 0.25s, translate 0.35s var(--ease-soft) 0.25s; }
  .auth-swap-enter-from { opacity: 0; translate: 0 14px; }
  .auth-swap-leave-to { opacity: 0; translate: 0 -10px; }
}
</style>
