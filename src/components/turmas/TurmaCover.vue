<script setup lang="ts">
/**
 * Capa da turma. Com `capa` (URL), mostra a foto com o mesmo tratamento em todas (duotone na cor da turma).
 * Sem foto, desenha uma capa tipográfica: pauta de caderno, margem vermelha e a sigla em serifa gigante.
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
      <span class="lines" aria-hidden="true" />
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
    font: italic 400 clamp(4rem, 12cqi + 2rem, 9rem) / 0.8 var(--font-serif);
    letter-spacing: -0.02em;
  }
  .cover[data-size="banner"] .sigla { font-size: clamp(5rem, 11vw, 10rem); }
  /* No celular o título ocupa a largura toda: a sigla vira só textura, bem apagada */
  @media (width < 48rem) { .cover[data-size="banner"] .sigla { opacity: 0.25; } }
}
</style>
