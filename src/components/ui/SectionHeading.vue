<script setup lang="ts">
/**
 * O cabeçalho de seção que aparece em todos os sites:
 *   eyebrow (rótulo pequeno)  →  título com destaque  →  lead (parágrafo de apoio)
 *
 * Uso:
 *   <SectionHeading eyebrow="Cardápio" index="02" title="Do clique à sua" highlight="porta" lead="..." />
 *   <SectionHeading align="center" title="Vamos" highlight="conversar?" reveal="slow" as="h1" size="display" />
 *
 * O destaque pode vir no fim (highlight) ou no meio, usando o slot padrão com <mark>:
 *   <SectionHeading><template #title>Coisas que eu <mark>construí</mark> de ponta a ponta</template></SectionHeading>
 */
import { computed } from 'vue'
import { site, type EyebrowStyle, type HighlightStyle, type RevealStyle, type TitleAlign } from '@/config/site'

interface Props {
  title?: string
  highlight?: string
  /** Quebra a linha antes do destaque (como "Mais que um / lanche." do Urban Burger). */
  breakBeforeHighlight?: boolean
  eyebrow?: string
  /** Número da seção, aparece no estilo 'code': "// 02 — Projetos". */
  index?: string
  lead?: string
  align?: TitleAlign
  eyebrowStyle?: EyebrowStyle
  highlightStyle?: HighlightStyle
  reveal?: RevealStyle | 'slow' | 'none'
  as?: 'h1' | 'h2' | 'h3'
  size?: 'md' | 'lg' | 'display'
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  highlight: '',
  breakBeforeHighlight: false,
  eyebrow: '',
  index: '',
  lead: '',
  align: () => site.heading.align,
  eyebrowStyle: () => site.heading.eyebrow,
  highlightStyle: () => site.heading.highlight,
  reveal: () => site.motion.titleReveal,
  as: 'h2',
  size: 'lg',
})

// Os rótulos pequenos acima do título ("// Como funciona") saíram do site: o título já diz o assunto.
const eyebrowText = computed(() => {
  if (!props.eyebrow || !props.eyebrowStyle) return ''
  return ''
  if (props.eyebrowStyle === 'code') return `// ${props.index ? `${props.index} — ` : ''}${props.eyebrow}`
  return props.eyebrow
})
const revealAttr = computed(() => (props.reveal === 'none' ? undefined : props.reveal))
</script>

<template>
  <header class="heading" :data-align="align" :data-highlight="highlightStyle" :data-size="size">
    <p v-if="eyebrowText" class="eyebrow label" :data-style="eyebrowStyle" data-fade>{{ eyebrowText }}</p>

    <component :is="as" class="title" :data-reveal="revealAttr">
      <slot name="title">
        {{ title }}<template v-if="highlight"><br v-if="breakBeforeHighlight" /><template v-else>{{ ' ' }}</template><mark>{{ highlight }}</mark></template>
      </slot>
    </component>

    <p v-if="lead || $slots.lead" class="lead" data-fade data-delay="0.15">
      <slot name="lead">{{ lead }}</slot>
    </p>
  </header>
</template>

<style scoped>
@layer components {
  .heading {
    display: grid;
    gap: var(--space-4);
    justify-items: start;
    text-align: start;
    margin-block-end: var(--space-12);
  }
  .heading[data-align="center"] { justify-items: center; text-align: center; }
  .heading[data-align="center"] .lead { margin-inline: auto; }

  /* Eyebrow */
  .eyebrow { display: flex; align-items: center; gap: var(--space-3); color: var(--color-text-muted); }
  .eyebrow[data-style="line"]::before {
    content: "";
    inline-size: 2rem;
    block-size: 2px;
    background: var(--color-accent);
  }
  .heading[data-align="center"] .eyebrow[data-style="line"]::after {
    content: "";
    inline-size: 2rem;
    block-size: 2px;
    background: var(--color-accent);
  }
  .eyebrow[data-style="plain"] { color: var(--color-accent-text); }

  /* Título */
  .title { max-inline-size: 18ch; font-size: var(--text-2xl); }
  .heading[data-size="md"] .title { font-size: var(--text-xl); max-inline-size: 24ch; }
  .heading[data-size="display"] .title { font-size: var(--text-display); max-inline-size: 12ch; text-transform: uppercase; }

  /* Destaque: :deep porque o <mark> pode vir do slot */
  .title :deep(mark) { background: none; color: inherit; }
  .heading[data-highlight="accent"] .title :deep(mark) { color: var(--color-accent); }
  .heading[data-highlight="serif"] .title :deep(mark) {
    font-family: var(--font-serif);
    font-style: italic;
    font-weight: 400;
    letter-spacing: -0.01em;
    text-transform: none;
  }
  .heading[data-highlight="outline"] .title :deep(mark) {
    color: transparent;
    -webkit-text-stroke: 1.5px var(--color-accent);
  }

  .lead { color: var(--color-text-muted); font-size: var(--text-lg); line-height: var(--leading-snug); }
}
</style>
