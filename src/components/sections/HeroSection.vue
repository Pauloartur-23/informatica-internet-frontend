<script setup lang="ts">
/**
 * Hero padrão dos sites Urban: status com ponto piscando, título gigante com a
 * segunda linha em destaque, texto de apoio, dois botões e "perks" em linha.
 * Com `image`, a foto fica de fundo com o degradê escuro da esquerda (Urban Burger/Training).
 * Sem imagem, usa grade exposta + marcas de canto (portfólio).
 *
 * Entrada (quando `ready`): título abre numa elipse com letras do centro (R1b, Lando/portfólio),
 * resto entra recortado de baixo. No scroll, a foto faz parallax e o conteúdo sobe e some.
 */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { site, type TitleAlign } from '@/config/site'
import BaseButton from '@/components/ui/BaseButton.vue'
import { gsap, prefersReducedMotion, scrollToTarget, SplitText } from '@/motion/useMotion'

interface Action { label: string; to?: string; href?: string }
interface Props {
  ready: boolean
  status?: string
  title: string
  highlight?: string
  lead?: string
  primary?: Action
  secondary?: Action
  perks?: string[]
  image?: string
  imageAlt?: string
  align?: TitleAlign
  scrollTo?: string
}
const props = withDefaults(defineProps<Props>(), {
  status: '',
  highlight: '',
  lead: '',
  primary: undefined,
  secondary: undefined,
  perks: () => [],
  image: '',
  imageAlt: '',
  align: () => site.heading.align,
  scrollTo: '',
})

const root = ref<HTMLElement>()
let ctx: gsap.Context | null = null

function playIntro() {
  if (!root.value || prefersReducedMotion() || site.motion.engine !== 'gsap') return
  const el = root.value
  ctx = gsap.context(() => {
    const lines = gsap.utils.toArray<HTMLElement>('.hero-line')
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    lines.forEach((line, i) => {
      const chars = new SplitText(line, { type: 'chars' }).chars
      tl.fromTo(line, { clipPath: 'ellipse(20% 0% at 50% 100%)' }, { clipPath: 'ellipse(120% 140% at 50% 100%)', duration: 1.3, clearProps: 'clipPath' }, i * 0.15)
        .from(chars, { yPercent: 45, duration: 1.3, stagger: { amount: 0.015 * chars.length, from: 'center' } }, i * 0.15)
    })
    tl.from('.hero-status, .hero-lead, .hero-actions > *, .hero-perks li', {
      autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.07, ease: 'soft',
    }, 0.6)
      .from('.hero-media img', { scale: 1.15, autoAlpha: 0, duration: 1.6, ease: 'soft' }, 0)
      .from('.hero-grid, .mark', { autoAlpha: 0, scale: 1.08, duration: 1.4, stagger: 0.05, ease: 'soft' }, 0)
      .from('.hero-cue', { autoAlpha: 0, y: -10, duration: 0.6, ease: 'soft' }, 1.1)

    // Saída no scroll: foto em parallax, conteúdo sobe e some
    const st = { trigger: el, start: 'top top', end: 'bottom top', scrub: true }
    gsap.to('.hero-media img', { yPercent: 12, scale: 1.05, ease: 'none', scrollTrigger: st })
    gsap.to('.hero-content', { yPercent: -18, autoAlpha: 0.2, ease: 'none', scrollTrigger: st })
  }, el)
}

watch(() => props.ready, (r) => r && playIntro())
onMounted(() => props.ready && playIntro())
onUnmounted(() => ctx?.revert())
</script>

<template>
  <section ref="root" class="hero" :data-align="align" :data-has-image="!!image" aria-label="Início">
    <div v-if="image" class="hero-media" aria-hidden="true">
      <img :src="image" :alt="imageAlt" fetchpriority="high" />
    </div>
    <template v-else>
      <div class="hero-grid" aria-hidden="true" />
      <span v-for="c in ['tl', 'tr', 'bl', 'br']" :key="c" class="mark" :data-corner="c" aria-hidden="true" />
    </template>

    <div class="hero-content container">
      <p v-if="status" class="hero-status label"><span class="pulse" aria-hidden="true" />{{ status }}</p>

      <h1 class="hero-title" :aria-label="`${title} ${highlight}`.trim()">
        <span class="hero-line" aria-hidden="true">{{ title }}</span>
        <span v-if="highlight" class="hero-line hero-line--accent" aria-hidden="true">{{ highlight }}</span>
      </h1>

      <p v-if="lead" class="hero-lead">{{ lead }}</p>

      <div v-if="primary || secondary" class="hero-actions">
        <BaseButton v-if="primary" v-bind="primary" variant="solid" />
        <BaseButton v-if="secondary" v-bind="secondary" variant="outline" />
      </div>

      <ul v-if="perks.length" class="hero-perks">
        <li v-for="perk in perks" :key="perk"><span class="dot" aria-hidden="true">✷</span>{{ perk }}</li>
      </ul>
    </div>

    <button v-if="scrollTo" class="hero-cue" type="button" aria-label="Rolar para a próxima seção" @click="scrollToTarget(scrollTo)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
  </section>
</template>

<style scoped>
@layer components {
  .hero {
    position: relative;
    display: grid;
    align-items: center;
    min-block-size: 100svh;
    padding-block: calc(var(--header-h) + var(--space-12)) var(--space-24);
    overflow: clip;
    isolation: isolate;
  }

  /* Foto de fundo com o degradê do Urban Burger: escuro à esquerda, some para a direita e para baixo */
  .hero-media { position: absolute; inset: 0; z-index: -1; }
  .hero-media img { inline-size: 100%; block-size: 100%; object-fit: cover; object-position: 70% center; }
  .hero-media::after {
    content: "";
    position: absolute;
    inset: 0;
    background:
      linear-gradient(90deg, var(--color-bg) 0%, color-mix(in oklch, var(--color-bg) 75%, transparent) 35%, transparent 70%),
      linear-gradient(0deg, var(--color-bg) 0%, transparent 30%);
  }
  .hero[data-align="center"] .hero-media::after {
    background: radial-gradient(ellipse at center, color-mix(in oklch, var(--color-bg) 70%, transparent), var(--color-bg) 85%);
  }

  /* Sem imagem: grade exposta e marcas de canto */
  .hero-grid {
    position: absolute;
    inset: 0;
    z-index: -1;
    background-image:
      linear-gradient(var(--color-line) 1px, transparent 1px),
      linear-gradient(90deg, var(--color-line) 1px, transparent 1px);
    background-size: calc(100% / 12) 6rem;
    mask-image: radial-gradient(ellipse at 30% 50%, #000 20%, transparent 75%);
    opacity: 0.5;
  }
  .mark { position: absolute; inline-size: 1rem; aspect-ratio: 1; border: 0 solid var(--color-accent); }
  .mark[data-corner="tl"] { inset: calc(var(--header-h) + var(--space-4)) auto auto var(--gutter); border-width: 1px 0 0 1px; }
  .mark[data-corner="tr"] { inset: calc(var(--header-h) + var(--space-4)) var(--gutter) auto auto; border-width: 1px 1px 0 0; }
  .mark[data-corner="bl"] { inset: auto auto var(--space-8) var(--gutter); border-width: 0 0 1px 1px; }
  .mark[data-corner="br"] { inset: auto var(--gutter) var(--space-8) auto; border-width: 0 1px 1px 0; }

  .hero-content { display: grid; justify-items: start; gap: var(--space-6); }
  .hero[data-align="center"] .hero-content { justify-items: center; text-align: center; }

  .hero-status {
    display: inline-flex;
    align-items: center;
    padding: var(--space-2) var(--space-4);
    border: 1px solid color-mix(in oklch, var(--color-accent) 40%, transparent);
    border-radius: var(--radius-full);
    background: color-mix(in oklch, var(--color-bg) 60%, transparent);
    color: var(--color-accent-text);
  }

  .hero-title {
    display: grid;
    font-size: var(--text-display);
    line-height: 0.88;
    text-transform: uppercase;
  }
  .hero-line { display: block; padding-block-end: 0.06em; }
  .hero-line--accent { color: var(--color-accent); }

  .hero-lead { font-size: var(--text-lg); line-height: var(--leading-snug); color: var(--color-text-muted); max-inline-size: 40ch; }
  .hero-actions { display: flex; flex-wrap: wrap; gap: var(--space-3); }
  .hero[data-align="center"] .hero-actions { justify-content: center; }
  .hero-perks { display: flex; flex-wrap: wrap; gap: var(--space-3) var(--space-8); font-size: var(--text-sm); }
  .hero[data-align="center"] .hero-perks { justify-content: center; }
  .hero-perks li { display: inline-flex; align-items: center; gap: var(--space-2); }
  .dot { color: var(--color-accent); }

  .hero-cue {
    position: absolute;
    inset: auto auto var(--space-8) 50%;
    translate: -50% 0;
    display: grid;
    place-items: center;
    inline-size: 2.75rem;
    aspect-ratio: 1;
    border: var(--line);
    border-radius: var(--radius-full);
    animation: cue 2s ease-in-out infinite;
    transition: border-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui);
  }
  .hero-cue svg { inline-size: 1.1rem; fill: none; stroke: currentColor; stroke-width: 2; }
  @media (hover: hover) { .hero-cue:hover { border-color: var(--color-accent); color: var(--color-accent-text); } }
  @keyframes cue { 50% { translate: -50% 6px; } }
}
</style>
