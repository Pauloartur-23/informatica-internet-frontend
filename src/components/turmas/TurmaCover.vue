<script setup lang="ts">
/**
 * Capa da turma. Com `capa` (URL), mostra a foto com o mesmo tratamento em todas (duotone na cor da turma).
 * Sem foto, desenha uma capa tipográfica sóbria: a cor da turma em degradê suave e a sigla em letra grande.
 */
import { computed } from 'vue'
import type { Turma } from '@/api/sala'
import { siglaTurma, turmaHue } from '@/composables/turma'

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
      <span class="grade" aria-hidden="true" />
      <span class="sigla" aria-hidden="true">{{ sigla }}</span>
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
  /* Textura discreta: pontos finos que somem para a esquerda */
  .grade {
    position: absolute; inset: 0;
    background: radial-gradient(oklch(100% 0 0 / 0.14) 1px, transparent 1.4px) 0 0 / 14px 14px;
    mask-image: linear-gradient(100deg, transparent 35%, #000 90%);
  }
  .sigla {
    position: absolute; inset-inline-end: 6%; inset-block-end: -0.12em;
    color: oklch(88% 0.06 var(--h) / 0.9);
    font: 800 clamp(4rem, 12cqi + 2rem, 9rem) / 0.8 var(--font-display, inherit);
    letter-spacing: -0.06em; opacity: 0.55;
  }
  .cover[data-size="card"] .tint { background: linear-gradient(125deg, oklch(42% 0.1 var(--h)), oklch(26% 0.07 calc(var(--h) + 20))); }
  .cover[data-size="card"] .sigla { font-size: clamp(3.5rem, 7vw, 5rem); opacity: 0.4; }
  .cover[data-size="banner"] .sigla { font-size: clamp(5rem, 11vw, 10rem); }
  /* No celular o título ocupa a largura toda: a sigla vira só textura, bem apagada */
  @media (width < 48rem) { .cover[data-size="banner"] .sigla { opacity: 0.25; } }
}
</style>
