<script setup lang="ts">
/** Rodapé: nome gigante vazado, colunas de links vindas de site.footer e contato. */
import { RouterLink } from 'vue-router'
import { site } from '@/config/site'
import DotWordmark from '@/components/ui/DotWordmark.vue'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <div class="container inner">
      <div class="top">
        <div class="intro">
          <p class="brand"><span class="accent" aria-hidden="true">§</span> {{ site.name }}</p>
          <p class="muted">{{ site.tagline }}</p>
          <a v-if="site.contact.email" class="mail" :href="`mailto:${site.contact.email}`">{{ site.contact.email }}</a>
        </div>
        <nav v-for="col in site.footer" :key="col.title" class="col" :aria-label="col.title">
          <p class="label muted">{{ col.title }}</p>
          <ul role="list">
            <li v-for="link in col.links" :key="link.to"><RouterLink :to="link.to">{{ link.label }}</RouterLink></li>
          </ul>
        </nav>
      </div>
      <div class="big">
        <DotWordmark :text="site.name" />
        <p class="big-dica label muted" aria-hidden="true">Passe o mouse</p>
      </div>
      <div class="bottom label muted">
        <span>© {{ year }} {{ site.name }}</span>
        <span>Feito para professores e alunos</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
@layer components {
  .footer { padding-block: var(--space-16) var(--space-8); border-block-start: var(--line); }
  .inner { display: grid; gap: var(--space-12); }
  .top { display: grid; gap: var(--space-8) var(--space-12); grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); }
  .intro { display: grid; gap: var(--space-3); align-content: start; grid-column: 1 / -1; }
  .brand { font: 800 var(--text-md) / 1 var(--font-display); text-transform: uppercase; letter-spacing: -0.02em; }
  .mail { font-weight: 600; inline-size: fit-content; }
  .col { display: grid; gap: var(--space-4); align-content: start; }
  .col ul { display: grid; gap: var(--space-3); padding: 0; margin: 0; list-style: none; }
  .col a, .mail { transition: color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { .col a:hover, .mail:hover { color: var(--color-accent-text); } }
  @media (width >= 64rem) {
    .top { grid-template-columns: 2fr repeat(3, 1fr); }
    .intro { grid-column: auto; }
  }
  .big { position: relative; display: grid; gap: var(--space-2); }
  .big-dica { justify-self: end; opacity: 0.6; }
  @media (hover: none) { .big-dica { display: none; } }
  .bottom { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-2) var(--space-8); }
}
</style>
