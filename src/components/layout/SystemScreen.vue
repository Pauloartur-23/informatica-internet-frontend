<script setup lang="ts">
/**
 * Moldura das telas de sistema (403, 500, manutenção, offline, sucesso…): tela cheia, sem header,
 * marca no topo, código grande em contorno ao fundo, título com destaque e ações.
 *
 *   <SystemScreen code="403" eyebrow="Sem permissão" title="Esta área é" highlight="restrita" lead="…">
 *     <template #actions>botões</template>
 *     conteúdo extra
 *   </SystemScreen>
 */
import { RouterLink } from 'vue-router'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import { site } from '@/config/site'

withDefaults(defineProps<{ code?: string; eyebrow?: string; title: string; highlight?: string; lead?: string; tone?: 'accent' | 'danger' | 'success' }>(), {
  code: '', eyebrow: '', highlight: '', lead: '', tone: 'accent',
})
</script>

<template>
  <div class="sys" :data-tone="tone">
    <header class="top">
      <RouterLink to="/" class="brand"><span class="star" aria-hidden="true">§</span> {{ site.name }}</RouterLink>
      <slot name="top" />
    </header>
    <p v-if="code" class="code" aria-hidden="true">{{ code }}</p>
    <div class="body">
      <slot name="icon" />
      <SectionHeading as="h1" size="lg" reveal="none" :eyebrow="eyebrow" :title="title" :highlight="highlight" :lead="lead" />
      <div v-if="$slots.actions" class="actions"><slot name="actions" /></div>
      <slot />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .sys {
    --tone: var(--color-accent);
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr;
    min-block-size: 100dvh;
    overflow: clip;
    padding: var(--space-6) var(--gutter) var(--space-12);
    background: var(--color-bg);
  }
  .sys[data-tone="danger"] { --tone: oklch(65% 0.2 25); }
  .sys[data-tone="success"] { --tone: var(--color-success); }
  .top { position: relative; z-index: 1; display: flex; justify-content: space-between; align-items: center; gap: var(--space-4); }
  .brand { display: inline-flex; align-items: center; gap: var(--space-2); color: inherit; font: 800 var(--text-sm) / 1 var(--font-display); text-decoration: none; text-transform: uppercase; }
  .star { color: var(--color-accent); }
  .code {
    position: absolute;
    inset-inline-end: -0.05em;
    inset-block-end: -0.12em;
    max-inline-size: none;
    font: 800 clamp(9rem, 34vw, 30rem) / 0.8 var(--font-display);
    letter-spacing: var(--tracking-display);
    color: transparent;
    -webkit-text-stroke: 1.5px color-mix(in oklch, var(--tone) 55%, transparent);
    pointer-events: none;
    user-select: none;
  }
  .body { position: relative; z-index: 1; display: grid; align-content: center; justify-items: start; gap: var(--space-6); inline-size: min(100%, 40rem); padding-block: var(--space-12); }
  @media (width >= 64rem) { .body { margin-inline-start: 8vw; } }
  .body :deep(.heading) { margin-block-end: 0; }
  .actions { display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: center; }
}
</style>
