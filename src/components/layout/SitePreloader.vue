<script setup lang="ts">
/**
 * Tela de abertura. Junta o splash do Urban Burger (mínimo de 600ms para não piscar)
 * com o preloader do portfólio (contador 0→100 e saída numa elipse para cima).
 * Aparece uma vez por sessão. Emite `done` quando a página pode começar a animar.
 */
import { onMounted, ref } from 'vue'
import { site } from '@/config/site'
import { gsap, prefersReducedMotion } from '@/motion/useMotion'

const emit = defineEmits<{ done: [] }>()
const root = ref<HTMLElement>()
const count = ref(0)
const visible = ref(site.motion.preloader)

function finish() {
  visible.value = false
  emit('done')
}

onMounted(async () => {
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))])
  let seen = false
  try {
    seen = sessionStorage.getItem('preloader-visto') === '1'
    sessionStorage.setItem('preloader-visto', '1')
  } catch {
    // sessionStorage bloqueado: segue mostrando a abertura
  }
  if (!site.motion.preloader || seen || prefersReducedMotion() || !root.value) return finish()

  const el = root.value
  const counter = { v: 0 }
  gsap
    .timeline({ onComplete: () => { visible.value = false } })
    .to(counter, { v: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: () => (count.value = Math.round(counter.v)) }, 0)
    .from(el.querySelectorAll('.name span'), { yPercent: 110, duration: 0.8, stagger: 0.03, ease: 'soft' }, 0.1)
    .fromTo(el.querySelector('.bar i'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'power2.inOut' }, 0)
    .to(el.querySelector('.inner'), { autoAlpha: 0, y: -30, duration: 0.3, ease: 'power2.in' }, 1.4)
    // A página começa a animar junto com a saída, sem esperar ela terminar
    .call(() => emit('done'), [], 1.5)
    .to(el, { clipPath: 'ellipse(140% 0% at 50% 0%)', duration: 0.9, ease: 'curtain' }, 1.5)
})
</script>

<template>
  <div v-if="visible" ref="root" class="preloader" role="status" :aria-label="`Carregando ${site.name}`">
    <div class="inner">
      <p class="name" aria-hidden="true">
        <span v-for="(ch, i) in [...site.name]" :key="i">{{ ch === ' ' ? ' ' : ch }}</span>
      </p>
      <div class="foot">
        <span class="label muted">{{ site.tagline }}</span>
        <span class="bar" aria-hidden="true"><i /></span>
        <span class="count" aria-hidden="true">{{ count }}<small>%</small></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .preloader {
    position: fixed;
    inset: 0;
    z-index: var(--z-top);
    display: grid;
    padding: var(--gutter);
    background: var(--color-curtain-b);
    color: var(--paper-100);
    clip-path: ellipse(140% 140% at 50% 0%);
  }
  .inner { display: grid; grid-template-rows: 1fr auto; gap: var(--space-8); }
  .name {
    display: flex;
    align-self: center;
    justify-self: center;
    overflow: clip;
    max-inline-size: none;
    font: 800 var(--text-3xl) / 0.95 var(--font-display);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    white-space: nowrap;
  }
  .name span { display: inline-block; }
  .foot { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: var(--space-4); }
  .bar {
    grid-column: 1 / -1;
    grid-row: 1;
    position: relative;
    block-size: 2px;
    background: oklch(100% 0 0 / 0.15);
  }
  .bar i { position: absolute; inset: 0; background: var(--color-accent); transform-origin: left; }
  .count {
    font: 700 var(--text-2xl) / 0.8 var(--font-display);
    font-variant-numeric: tabular-nums;
    letter-spacing: var(--tracking-display);
  }
  .count small { font-size: 0.4em; color: var(--color-accent); }
}
</style>
