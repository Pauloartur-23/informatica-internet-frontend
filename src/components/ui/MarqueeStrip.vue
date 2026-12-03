<script setup lang="ts">
/**
 * Faixa de texto que anda junto com o scroll (R13, landonorris.com) e,
 * no engine 'css', roda sozinha em loop (carrossel de logos do Urban Burger).
 */
import { onMounted, onUnmounted, ref } from 'vue'
import { site } from '@/config/site'
import { gsap, prefersReducedMotion } from '@/motion/useMotion'

const props = withDefaults(defineProps<{ items: string[]; tilt?: boolean }>(), { tilt: true })
const track = ref<HTMLElement>()
let ctx: gsap.Context | null = null

onMounted(() => {
  if (!track.value || prefersReducedMotion() || site.motion.engine !== 'gsap') return
  ctx = gsap.context(() => {
    gsap.fromTo(track.value!, { xPercent: 0 }, {
      xPercent: -25,
      ease: 'none',
      scrollTrigger: { trigger: track.value!, start: 'top bottom', end: 'bottom top', scrub: 0 },
    })
  })
})
onUnmounted(() => ctx?.revert())
</script>

<template>
  <div class="marquee" :data-tilt="props.tilt" :data-engine="site.motion.engine" aria-hidden="true">
    <div ref="track" class="track">
      <template v-for="n in 3" :key="n">
        <span v-for="item in props.items" :key="`${n}-${item}`" class="item">{{ item }}<span class="sep">✷</span></span>
      </template>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .marquee {
    overflow: clip;
    padding-block: var(--space-4);
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .marquee[data-tilt="true"] { rotate: -2deg; margin-inline: -2%; }
  .track { display: flex; inline-size: max-content; }
  .marquee[data-engine="css"] .track { animation: marquee 28s linear infinite; }
  .item {
    display: inline-flex;
    align-items: center;
    gap: var(--space-6);
    padding-inline-end: var(--space-6);
    font: 700 var(--text-xl) / 1 var(--font-display);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    white-space: nowrap;
  }
  .sep { font-size: 0.6em; }
  @keyframes marquee { to { translate: -33.333% 0; } }
}
</style>
