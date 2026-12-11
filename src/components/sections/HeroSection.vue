<script setup lang="ts">
/**
 * Topo da home, dividido ao meio: à esquerda um painel grafite com o título, o texto e os botões;
 * à direita a foto. No celular a foto vem em cima, mais baixa, e o painel embaixo.
 * Entrada (quando `ready`): as linhas do título sobem recortadas, a foto abre de lado.
 */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { gsap, prefersReducedMotion, scrollToTarget } from '@/motion/useMotion'
import { site } from '@/config/site'

interface Action { label: string; to?: string; href?: string }
const props = withDefaults(defineProps<{
  ready: boolean
  title: string
  highlight?: string
  lead?: string
  primary?: Action
  secondary?: Action
  image?: string
  imageAlt?: string
  scrollTo?: string
}>(), { highlight: '', lead: '', primary: undefined, secondary: undefined, image: '', imageAlt: '', scrollTo: '' })

const root = ref<HTMLElement>()
let ctx: gsap.Context | null = null

function playIntro() {
  if (!root.value || prefersReducedMotion() || site.motion.engine !== 'gsap') return
  ctx = gsap.context(() => {
    gsap.timeline({ defaults: { ease: 'soft' } })
      .from('.hero-line', { yPercent: 105, duration: 1.1, stagger: 0.12 }, 0.1)
      .from('.hero-lead, .hero-actions > *', { autoAlpha: 0, y: 18, duration: 0.8, stagger: 0.07 }, 0.5)
      .from('.hero-media', { clipPath: 'inset(0 0 0 100%)', duration: 1.3, ease: 'curtain' }, 0)
      .from('.hero-media img', { scale: 1.15, duration: 1.8 }, 0)
    gsap.to('.hero-media img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: root.value, start: 'top top', end: 'bottom top', scrub: true } })
  }, root.value)
}
watch(() => props.ready, (r) => r && playIntro())
onMounted(() => props.ready && playIntro())
onUnmounted(() => ctx?.revert())
</script>

<template>
  <section ref="root" class="hero" aria-label="Início">
    <div class="hero-painel">
      <div class="hero-conteudo">
        <h1 class="hero-title" :aria-label="`${title} ${highlight}`.trim()">
          <span class="hero-mask"><span class="hero-line" aria-hidden="true">{{ title }}</span></span>
          <span v-if="highlight" class="hero-mask"><span class="hero-line hero-line--destaque" aria-hidden="true">{{ highlight }}</span></span>
        </h1>
        <p v-if="lead" class="hero-lead">{{ lead }}</p>
        <div v-if="primary || secondary" class="hero-actions">
          <BaseButton v-if="primary" v-bind="primary" variant="solid" />
          <BaseButton v-if="secondary" v-bind="secondary" variant="outline" />
        </div>
      </div>
      <button v-if="scrollTo" class="hero-cue" type="button" aria-label="Rolar para a próxima seção" @click="scrollToTarget(scrollTo)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        <span>Ver como funciona</span>
      </button>
    </div>
    <div v-if="image" class="hero-media">
      <img :src="image" :alt="imageAlt" fetchpriority="high" />
    </div>
  </section>
</template>

<style scoped>
@layer components {
  .hero {
    --painel: oklch(21% 0.006 80);
    display: grid;
    grid-template-rows: auto 1fr;
    min-block-size: 100svh;
    background: var(--painel);
    color: oklch(96% 0.006 85);
  }
  .hero-media { order: -1; position: relative; overflow: hidden; block-size: 42svh; }
  .hero-media img { position: absolute; inset: 0; inline-size: 100%; block-size: 110%; object-fit: cover; object-position: center 40%; }
  .hero-media::after { content: ""; position: absolute; inset: 0; background: linear-gradient(0deg, var(--painel), transparent 35%); }

  .hero-painel { position: relative; display: grid; align-content: center; padding: var(--space-8) var(--gutter) var(--space-16); }
  .hero-conteudo { display: grid; justify-items: start; gap: var(--space-6); max-inline-size: 34rem; }
  .hero-title { display: grid; font-size: clamp(2.6rem, 1.6rem + 3.6vw, 4.75rem); line-height: 0.95; letter-spacing: -0.045em; text-wrap: balance; }
  .hero-mask { display: block; overflow: clip; padding-block-end: 0.08em; }
  .hero-line { display: block; }
  .hero-line--destaque { color: var(--color-accent); font-family: var(--font-serif); font-style: italic; font-weight: 400; letter-spacing: -0.02em; }
  .hero-lead { max-inline-size: 36ch; color: oklch(80% 0.008 85); font-size: var(--text-md); line-height: var(--leading-snug); }
  .hero-actions { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-block-start: var(--space-2); }

  .hero-cue {
    position: absolute; inset: auto auto var(--space-6) var(--gutter);
    display: inline-flex; align-items: center; gap: var(--space-3);
    color: oklch(72% 0.008 85); font-size: var(--text-sm); font-weight: 600;
    transition: color var(--dur-fast) var(--ease-ui);
  }
  .hero-cue svg { inline-size: 2.25rem; padding: 0.55rem; border: 1px solid oklch(100% 0 0 / 0.18); border-radius: 50%; fill: none; stroke: currentColor; stroke-width: 2; animation: cue 2s ease-in-out infinite; }
  @media (hover: hover) { .hero-cue:hover { color: oklch(96% 0.006 85); } }
  @keyframes cue { 50% { translate: 0 4px; } }

  @media (width >= 56rem) {
    .hero { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: none; }
    .hero-media { order: 0; block-size: auto; }
    .hero-media::after { background: linear-gradient(90deg, oklch(21% 0.006 80 / 0.35), transparent 25%); }
    .hero-painel { padding: calc(var(--header-h) + var(--space-12)) var(--space-12) var(--space-24) var(--gutter); }
  }
  @media (prefers-reduced-motion: reduce) { .hero-cue svg { animation: none; } }
}
</style>
