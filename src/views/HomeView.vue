<script setup lang="ts">
import HeroSection from '@/components/sections/HeroSection.vue'
import StepsSection from '@/components/sections/StepsSection.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import MarqueeStrip from '@/components/ui/MarqueeStrip.vue'
import { home } from '@/data/content'
import { useAuthStore } from '@/stores/auth'

defineProps<{ ready: boolean }>()
const auth = useAuthStore()
</script>

<template>
  <div>
    <HeroSection
      :ready="ready"
      v-bind="home.hero"
      :primary="auth.isLoggedIn ? { label: 'Ir para minhas turmas', to: '/turmas' } : home.hero.primary"
      scroll-to="#como-funciona"
    />
    <MarqueeStrip :items="home.marquee" />

    <StepsSection id="como-funciona" eyebrow="Como funciona" index="01" title="Do código da turma à" highlight="nota" :steps="home.steps" />

    <section id="atividades" class="section section--alt">
      <div class="container tipos-wrap">
        <SectionHeading eyebrow="Tipos de atividade" index="02" reveal="block">
          <template #title>Muito mais que <mark>texto e PDF</mark></template>
          <template #lead>Cada atividade é montada em blocos e mostrada do jeito que foi pensada, em qualquer tela.</template>
        </SectionHeading>
        <ol class="tipos" role="list">
          <li v-for="t in home.tipos" :key="t.n" class="tipo" data-fade>
            <span class="tipo-n" aria-hidden="true">{{ t.n }}</span>
            <p class="label accent">{{ t.nome }}</p>
            <h3 class="tipo-titulo">{{ t.titulo }}</h3>
            <p class="tipo-texto">{{ t.texto }}</p>
          </li>
        </ol>
      </div>
    </section>

    <section id="provas" class="section">
      <div class="container prova">
        <figure class="prova-foto" data-fade>
          <img :src="home.prova.foto.src" :alt="home.prova.foto.alt" :width="home.prova.foto.width" :height="home.prova.foto.height" loading="lazy" decoding="async" />
          <figcaption class="label muted">Fig. 01 · Prova virada, relógio correndo</figcaption>
        </figure>
        <div class="prova-texto">
          <SectionHeading eyebrow="Provas" index="03" title="Privacidade de" highlight="verdade" />
          <dl class="pontos">
            <div v-for="p in home.prova.pontos" :key="p.titulo" class="ponto" data-fade>
              <dt>{{ p.titulo }}</dt>
              <dd class="muted">{{ p.texto }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <CtaBand
      title="Sua próxima turma começa"
      highlight="hoje."
      :label="auth.isLoggedIn ? 'Ir para minhas turmas' : 'Criar conta grátis'"
      :to="auth.isLoggedIn ? '/turmas' : '/cadastro'"
    />
  </div>
</template>

<style scoped>
@layer components {
  .tipos-wrap { display: grid; gap: var(--space-12); }
  .tipos { display: grid; gap: var(--gutter); counter-reset: tipo; }
  .tipo {
    position: relative; display: grid; align-content: start; gap: var(--space-3);
    padding: var(--space-8) var(--space-6) var(--space-6); border-block-start: var(--line);
  }
  .tipo-n { position: absolute; inset: var(--space-4) var(--space-6) auto auto; color: var(--color-text-muted); font: italic 400 var(--text-2xl) / 1 var(--font-serif); opacity: 0.5; }
  .tipo-titulo { max-inline-size: 16ch; padding-inline-end: 3rem; font-size: var(--text-xl); letter-spacing: -0.035em; line-height: 1; }
  .tipo-texto { color: var(--color-text-muted); }
  .prova { display: grid; gap: var(--space-12); align-items: center; }
  .prova-foto { display: grid; gap: var(--space-3); margin: 0; }
  .prova-foto img { inline-size: 100%; block-size: auto; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius-md); filter: saturate(0.85); }
  .prova-texto { display: grid; gap: var(--space-8); }
  .pontos { display: grid; gap: 0; }
  .ponto { display: grid; gap: var(--space-1); padding-block: var(--space-4); border-block-start: var(--line); }
  .ponto dt { font: 700 var(--text-md) / 1.2 var(--font-display); letter-spacing: -0.02em; }
  .ponto dd { margin: 0; }
  @media (width >= 48rem) {
    .tipos { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .tipo:nth-child(2) { translate: 0 var(--space-12); }
    .tipo:nth-child(3) { translate: 0 var(--space-24); }
    .tipos-wrap { padding-block-end: var(--space-24); }
  }
  @media (width >= 64rem) {
    .prova { grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: var(--space-16); }
  }
}
</style>
