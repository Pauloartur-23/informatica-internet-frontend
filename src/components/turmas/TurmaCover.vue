<script setup lang="ts">
/**
 * Capa da turma. Com `capa` (URL), mostra a foto com o mesmo tratamento em todas (duotone na cor da turma).
 * Sem foto, desenha uma capa tipográfica: pauta de caderno, margem vermelha e a sigla em letra grande.
 */
import { computed } from 'vue'
import type { Turma } from '@/api/sala'
import { siglaTurma, turmaHue } from '@/composables/turma'
import AppIcon from '@/components/kit/AppIcon.vue'

const props = withDefaults(defineProps<{ turma: Pick<Turma, 'id' | 'nome' | 'capa' | 'cor'>; size?: 'card' | 'banner'; priority?: boolean }>(), { size: 'card' })
const hue = computed(() => turmaHue(props.turma))
const sigla = computed(() => siglaTurma(props.turma.nome))
</script>

<template>
  <div class="cover" :data-size="size" :style="{ '--h': hue }">
    <img
      v-if="turma.capa"
      class="photo"
      :src="turma.capa"
      alt=""
      :loading="priority ? 'eager' : 'lazy'"
      :fetchpriority="priority ? 'high' : undefined"
      decoding="async"
    />
    <template v-else>
      <span class="lines" aria-hidden="true" />
      <span v-if="size === 'card'" class="selo" aria-hidden="true"><AppIcon name="book" /></span>
      <span v-else class="sigla" aria-hidden="true">{{ sigla }}</span>
    </template>
    <span class="tint" aria-hidden="true" />
  </div>
</template>

<style scoped>
@layer components {
  .cover {
    position: relative; overflow: hidden; isolation: isolate;
    aspect-ratio: 16 / 9; background: oklch(30% 0.07 var(--h));
  }
  .cover[data-size="banner"] { aspect-ratio: auto; block-size: 100%; }
  .photo { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; filter: grayscale(1) contrast(1.05); mix-blend-mode: luminosity; }
  .tint { position: absolute; inset: 0; z-index: -1; background: linear-gradient(160deg, oklch(46% 0.12 var(--h)), oklch(18% 0.05 calc(var(--h) + 25))); }
  .photo ~ .tint { z-index: 1; mix-blend-mode: multiply; opacity: 0.75; }
  /* Pauta de caderno com a margem */
  .lines {
    position: absolute; inset: 0;
    background:
      linear-gradient(90deg, transparent 12%, oklch(70% 0.16 20 / 0.55) 12% calc(12% + 1px), transparent calc(12% + 1px)),
      repeating-linear-gradient(180deg, transparent 0 1.35rem, oklch(100% 0 0 / 0.09) 1.35rem calc(1.35rem + 1px));
  }
  .sigla {
    position: absolute; inset-inline-end: 6%; inset-block-end: -0.12em;
    color: oklch(88% 0.06 var(--h) / 0.9);
    font: 800 clamp(4rem, 12cqi + 2rem, 9rem) / 0.8 var(--font-display, inherit);
    letter-spacing: -0.06em; opacity: 0.55;
  }
  /* No card: faixa colorida mais viva com um selo de ícone, como na referência */
  .cover[data-size="card"] .tint { background: linear-gradient(120deg, oklch(56% 0.15 var(--h)), oklch(38% 0.12 calc(var(--h) + 20))); }
  .selo {
    position: absolute; inset-inline-end: 7%; inset-block-start: 50%; translate: 0 -50%;
    display: grid; place-items: center; inline-size: 3.4rem; aspect-ratio: 1; border-radius: var(--radius-sm);
    background: oklch(100% 0 0 / 0.16); border: 1px solid oklch(100% 0 0 / 0.3); color: oklch(98% 0.01 var(--h));
  }
  .selo :deep(svg) { inline-size: 1.6rem; }
  .cover[data-size="banner"] .sigla { font-size: clamp(5rem, 11vw, 10rem); }
  /* No celular o título ocupa a largura toda: a sigla vira só textura, bem apagada */
  @media (width < 48rem) { .cover[data-size="banner"] .sigla { opacity: 0.25; } }
}
</style>
