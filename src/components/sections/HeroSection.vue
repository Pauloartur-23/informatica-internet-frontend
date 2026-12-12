<script setup lang="ts">
/**
 * Topo da home: foto ocupando a tela toda e, por cima, um véu cinza com desfoque que vai da esquerda
 * (cinza firme, onde fica o texto) para a direita (some e mostra a foto). Título grande em caixa alta
 * com a segunda linha em azul, texto, dois botões e a seta centralizada embaixo.
 * Sem imagem, usa grade exposta + marcas de canto.
 *
 * Entrada (quando `ready`): título abre numa elipse com letras do centro (R1b, Lando/portfólio),
 * resto entra recortado de baixo. No scroll, a foto faz parallax e o conteúdo sobe e some.
 */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { site, type TitleAlign } from '@/config/site'
import BaseButton from '@/components/ui/BaseButton.vue'
import { canHover, gsap, prefersReducedMotion, scrollToTarget, SplitText } from '@/motion/useMotion'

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
  /** true: a imagem é uma ilustração com fundo transparente, mostrada inteira à direita, sem véu. */
  ilustracao?: boolean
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
  ilustracao: false,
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
      const chars = new SplitText(line, { type: 'words,chars', wordsClass: 'hero-palavra' }).chars
      tl.fromTo(line, { clipPath: 'ellipse(20% 0% at 50% 100%)' }, { clipPath: 'ellipse(120% 140% at 50% 100%)', duration: 1.3, clearProps: 'clipPath' }, i * 0.15)
        .from(chars, { yPercent: 45, duration: 1.3, stagger: { amount: 0.015 * chars.length, from: 'center' } }, i * 0.15)
    })
    tl.from('.hero-status, .hero-lead, .hero-actions > *, .hero-perks li', {
      autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.07, ease: 'soft',
    }, 0.6)
      .fromTo('.hero-media img', { scale: 1.15, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.6, ease: 'soft' }, 0)
      .from('.hero-grid, .mark', { autoAlpha: 0, scale: 1.08, duration: 1.4, stagger: 0.05, ease: 'soft' }, 0)
      .from('.hero-cue', { autoAlpha: 0, y: -10, duration: 0.6, ease: 'soft' }, 1.1)

    // Saída no scroll: foto em parallax, conteúdo sobe e some
    const st = { trigger: el, start: 'top top', end: 'bottom top', scrub: true }
    // Só desloca a imagem (sem zoom), para ela voltar igual ao subir
    gsap.fromTo('.hero-media img', { yPercent: 0 }, { yPercent: 12, ease: 'none', immediateRender: false, scrollTrigger: st })

    // Desenho acompanha o mouse de leve (o texto vai para o lado oposto): dá profundidade
    if (props.ilustracao && canHover()) {
      const media = el.querySelector<HTMLElement>('.hero-media')!
      const conteudo = el.querySelector<HTMLElement>('.hero-content')!
      const mx = gsap.quickTo(media, 'x', { duration: 1.2, ease: 'power3' })
      const my = gsap.quickTo(media, 'y', { duration: 1.2, ease: 'power3' })
      const cx = gsap.quickTo(conteudo, 'x', { duration: 1.4, ease: 'power3' })
      const mover = (e: PointerEvent) => {
        const px = e.clientX / innerWidth - 0.5
        const py = e.clientY / innerHeight - 0.5
        mx(px * 28); my(py * 18); cx(px * -10)
      }
      el.addEventListener('pointermove', mover)
      el.addEventListener('pointerleave', () => { mx(0); my(0); cx(0) })
    }
    gsap.to('.hero-content', { yPercent: -18, autoAlpha: 0.2, ease: 'none', scrollTrigger: st })
  }, el)
}

watch(() => props.ready, (r) => r && playIntro())
onMounted(() => props.ready && playIntro())
onUnmounted(() => ctx?.revert())
</script>

<template>
  <section ref="root" class="hero" :data-align="align" :data-has-image="!!image" :data-ilustracao="ilustracao || undefined" aria-label="Início">
    <div v-if="image" class="hero-media" aria-hidden="true">
      <img :src="image" :alt="imageAlt" fetchpriority="high" />
      <img v-if="!ilustracao" :src="image" alt="" class="hero-desfoque" />
    </div>
    <div v-if="image" class="hero-veu" aria-hidden="true" />
    <template v-if="!image">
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

  /* Foto de fundo inteira; o véu cinza com desfoque cobre a esquerda e some para a direita */
  .hero { --veu: oklch(20% 0.03 265); }
  .hero-media { position: absolute; inset: 0; z-index: -2; overflow: hidden; }
  .hero-media img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: 75% center; }
  /* Cópia desfocada da foto, visível só na esquerda e sumindo para a direita */
  .hero-media .hero-desfoque {
    filter: blur(26px) saturate(0.6);
    scale: 1.08;
    mask-image: linear-gradient(90deg, #000 0%, #000 45%, transparent 80%);
    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 45%, transparent 80%);
  }
  .hero-veu {
    position: absolute; inset: 0; z-index: -1;
    background: linear-gradient(90deg,
      var(--veu) 0%,
      color-mix(in oklch, var(--veu) 94%, transparent) 30%,
      color-mix(in oklch, var(--veu) 78%, transparent) 46%,
      color-mix(in oklch, var(--veu) 40%, transparent) 64%,
      transparent 86%);
  }
  /* Base escura embaixo, para emendar com a faixa seguinte */
  .hero::after { content: ""; position: absolute; inset: auto 0 0; block-size: 22%; z-index: -1; background: linear-gradient(0deg, var(--color-bg), transparent); pointer-events: none; }
  @media (width < 48rem) {
    .hero-veu {
      background: linear-gradient(0deg, var(--veu) 0%, color-mix(in oklch, var(--veu) 90%, transparent) 45%, color-mix(in oklch, var(--veu) 50%, transparent) 70%, transparent 100%);
    }
    .hero-media .hero-desfoque {
      mask-image: linear-gradient(0deg, #000 40%, transparent 85%);
      -webkit-mask-image: linear-gradient(0deg, #000 40%, transparent 85%);
    }
    .hero { align-items: end; }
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
  /* À esquerda, mas puxado para o meio */
  @media (width >= 64rem) { .hero-content { padding-inline-start: clamp(var(--space-4), 3vw, 4rem); } }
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
    font-size: clamp(3.4rem, 1.4rem + 6.4vw, 8.4rem);
    line-height: 0.88;
    letter-spacing: -0.045em;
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

  /* Ilustração com fundo transparente: brilho azul atrás, desenho inteiro à direita */
  .hero[data-ilustracao] {
    background:
      radial-gradient(60% 70% at 76% 52%, color-mix(in oklch, var(--color-accent) 26%, transparent), transparent 70%),
      var(--color-bg);
  }
  .hero[data-ilustracao] .hero-media { inset: var(--header-h) 0 0 auto; inline-size: 52%; z-index: -1; }
  @media (width >= 64rem) {
    .hero[data-ilustracao] .hero-title { font-size: clamp(3rem, 1rem + 5vw, 6.6rem); }
    .hero[data-ilustracao] .hero-lead { max-inline-size: 34ch; }
  }
  .hero[data-ilustracao] .hero-media img {
    inset: 0; object-fit: contain; object-position: center;
    padding: var(--space-8) var(--space-8) var(--space-16) 0;
    filter: drop-shadow(0 30px 60px oklch(10% 0.05 260 / 0.45));
    animation: hero-flutuar 7s ease-in-out 1.6s infinite;
  }
  @keyframes hero-flutuar { 50% { translate: 0 -12px; } }
  @media (prefers-reduced-motion: reduce) { .hero[data-ilustracao] .hero-media img { animation: none; } }
  .hero[data-ilustracao]::after { block-size: 12%; }
  /* Degradê da cor cinza até o transparente, passando só pela borda do desenho */
  .hero[data-ilustracao] { --veu: oklch(19% 0.025 265); }
  /* Tema claro: o véu vira o papel claro do fundo */
  [data-theme="light"] .hero, [data-theme="light"] .hero[data-ilustracao] { --veu: var(--paper-100); }
  .hero[data-ilustracao] .hero-veu {
    background: linear-gradient(90deg,
      var(--veu) 0%,
      var(--veu) 38%,
      color-mix(in srgb, var(--veu) 75%, transparent) 46%,
      color-mix(in srgb, var(--veu) 35%, transparent) 53%,
      transparent 60%);
  }
  @media (width >= 64rem) { .hero[data-ilustracao] .hero-content { padding-inline-start: 0; } }
  @media (width < 64rem) {
    .hero[data-ilustracao] { align-items: end; }
    .hero[data-ilustracao] .hero-media { inset: var(--header-h) 0 auto 0; inline-size: 100%; block-size: 34%; }
    .hero[data-ilustracao] .hero-media img { padding: var(--space-4); }
    .hero[data-ilustracao] .hero-content { padding-block-start: 36vh; }
    .hero[data-ilustracao] { padding-block-end: var(--space-12); }
    .hero[data-ilustracao] .hero-cue { display: none; }
    .hero[data-ilustracao] .hero-veu { display: none; }
  }
}
</style>
