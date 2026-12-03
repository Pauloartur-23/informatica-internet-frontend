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
import { prefersReducedMotion } from '@/motion/useMotion'

const route = useRoute()
const target = computed(() => route.meta.authSide ?? 'left')
const side = ref(target.value) // lado do conteúdo/visual, trocado no meio da animação
const anim = ref<'' | 'to-left' | 'to-right'>('')
const visual = computed(() => route.meta.authVisual ?? { kicker: 'Área do cliente', title: site.name })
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
      <div class="visual-grid" />
      <div class="visual-text">
        <p class="label accent">{{ visual.kicker }}</p>
        <p class="visual-title">{{ visual.title }}</p>
      </div>
      <span class="visual-mark">§</span>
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
    min-block-size: 100dvh;
    padding-block-start: var(--header-h);
  }

  /* Visual: composição tipográfica sobre grade (sem foto) */
  .auth-visual { display: none; }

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
    .auth-visual {
      position: absolute;
      inset: 0;
      display: grid;
      align-content: end;
      padding: calc(var(--header-h) + var(--space-12)) var(--gutter) var(--space-16);
      overflow: clip;
    }
    .auth[data-side="left"] .auth-visual { padding-inline-start: calc(var(--panel) + var(--gutter) * 2); }
    .auth[data-side="right"] .auth-visual { padding-inline-end: calc(var(--panel) + var(--gutter) * 2); }
    .visual-grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(var(--color-line) 1px, transparent 1px),
        linear-gradient(90deg, var(--color-line) 1px, transparent 1px);
      background-size: 6rem 6rem;
      mask-image: radial-gradient(ellipse at 70% 60%, #000 10%, transparent 70%);
      opacity: 0.6;
    }
    .auth[data-side="right"] .visual-grid { mask-image: radial-gradient(ellipse at 30% 60%, #000 10%, transparent 70%); }
    .visual-text { position: relative; display: grid; gap: var(--space-4); }
    .visual-title {
      max-inline-size: 9ch;
      font: 800 var(--text-3xl) / 0.88 var(--font-display);
      letter-spacing: var(--tracking-display);
      text-transform: uppercase;
      text-wrap: balance;
    }
    .visual-mark {
      position: absolute;
      inset: calc(var(--header-h) + var(--space-8)) var(--gutter) auto auto;
      font-size: 6rem;
      line-height: 1;
      color: var(--color-accent);
      animation: spin 18s linear infinite;
    }
    .auth[data-side="right"] .visual-mark { inset-inline: var(--gutter) auto; }
    @keyframes spin { to { rotate: 360deg; } }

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
