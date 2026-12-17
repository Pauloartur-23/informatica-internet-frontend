<script setup lang="ts">
/** Faixa de fechamento das páginas internas: título grande + botão para o contato. */
import SectionHeading from '@/components/ui/SectionHeading.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

withDefaults(defineProps<{ title?: string; highlight?: string; label?: string; to?: string }>(), {
  title: 'Tem um projeto em',
  highlight: 'mente?',
  label: 'Fale com a gente',
  to: '/contato',
})
</script>

<template>
  <section class="section cta-band" data-theme="light">
    <div class="container inner">
      <SectionHeading :title="title" :highlight="highlight" highlight-style="accent" reveal="slow" />
      <BaseButton :to="to" :label="label" variant="pill" />
    </div>
  </section>
</template>

<style scoped>
@layer components {
  .cta-band { border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
  .inner { display: grid; gap: var(--space-6); align-items: end; }
  .inner .heading { margin-block-end: 0; }
  @media (width >= 64rem) { .inner { grid-template-columns: 1fr auto; } }
}
</style>
