<script setup lang="ts">
/**
 * Passos numerados ("Como funciona" do Urban Burger, princípios do portfólio):
 * número grande vazado no canto que acende no hover, cards entram um a um.
 */
import SectionHeading from '@/components/ui/SectionHeading.vue'
import type { TitleAlign } from '@/config/site'

interface Step { title: string; text: string }
withDefaults(defineProps<{
  id?: string
  eyebrow?: string
  index?: string
  title: string
  highlight?: string
  lead?: string
  align?: TitleAlign
  steps: Step[]
}>(), { id: undefined, eyebrow: '', index: '', highlight: '', lead: '', align: undefined })
</script>

<template>
  <section :id="id" class="section">
    <div class="container">
      <SectionHeading :eyebrow="eyebrow" :index="index" :title="title" :highlight="highlight" :lead="lead" :align="align" />
      <ol class="steps">
        <li v-for="(s, i) in steps" :key="s.title" class="step" data-fade :data-delay="i * 0.12">
          <span class="num" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="label accent">Passo {{ i + 1 }}</span>
          <h3>{{ s.title }}</h3>
          <p class="muted">{{ s.text }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
@layer components {
  .steps { display: grid; gap: var(--space-4); }
  @media (width >= 48rem) { .steps { grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); } }
  .step {
    position: relative;
    display: grid;
    align-content: start;
    gap: var(--space-3);
    padding: var(--space-8) var(--space-6);
    overflow: clip;
    border: var(--line);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    transition: border-color var(--dur-base) var(--ease-ui), translate var(--dur-base) var(--ease-soft);
  }
  .step h3 { font-size: var(--text-lg); letter-spacing: -0.02em; }
  .num {
    position: absolute;
    inset: -0.15em var(--space-4) auto auto;
    font: 800 6rem / 1 var(--font-display);
    color: transparent;
    -webkit-text-stroke: 1px var(--color-line);
    transition: -webkit-text-stroke-color var(--dur-base) var(--ease-ui);
  }
  @media (hover: hover) {
    .step:hover { border-color: var(--color-accent); translate: 0 -4px; }
    .step:hover .num { -webkit-text-stroke-color: var(--color-accent); }
  }
}
</style>
