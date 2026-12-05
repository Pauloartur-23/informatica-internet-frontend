<script setup lang="ts">
import { RouterLink } from 'vue-router'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
defineProps<{ ready: boolean }>()

const links = [
  { label: 'Minhas turmas', to: '/turmas', text: 'Onde ficam suas aulas' },
  { label: 'Tenho um código', to: '/turmas?entrar=1', text: 'Entrar numa turma' },
  { label: 'Como funciona', to: '/#como-funciona', text: 'Em três passos' },
  { label: 'Provas', to: '/#provas', text: 'Gabarito protegido' },
]
</script>

<template>
  <div class="page">
    <section class="section nf">
      <div class="container center">
        <p class="code" aria-hidden="true">404</p>
        <SectionHeading as="h1" size="lg" align="center" eyebrow="Erro 404" title="Esta página" highlight="não existe" lead="O link pode estar quebrado ou a página mudou de lugar." />
        <BaseButton to="/" label="Voltar ao início" variant="solid" />
        <ul class="links">
          <li v-for="l in links" :key="l.to">
            <RouterLink :to="l.to" class="link"><strong>{{ l.label }} →</strong><span class="muted">{{ l.text }}</span></RouterLink>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<style scoped>
@layer components {
  .nf { padding-block-start: 0; }
  .center { display: grid; justify-items: center; gap: var(--space-4); }
  .code {
    max-inline-size: none;
    font: 800 clamp(8rem, 30vw, 22rem) / 0.8 var(--font-display);
    letter-spacing: var(--tracking-display);
    color: transparent;
    -webkit-text-stroke: 1.5px var(--color-accent);
  }
  .links { display: grid; gap: var(--space-3); inline-size: 100%; max-inline-size: 48rem; margin-block-start: var(--space-12); }
  @media (width >= 48rem) { .links { grid-template-columns: repeat(4, 1fr); } }
  .link { display: grid; gap: var(--space-1); padding: var(--space-4); border: var(--line); border-radius: var(--radius-md); transition: border-color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { .link:hover { border-color: var(--color-accent); } }
}
</style>
