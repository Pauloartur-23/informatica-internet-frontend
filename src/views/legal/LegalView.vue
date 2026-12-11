<script setup lang="ts">
/**
 * Termos de uso e Política de privacidade: título, data, sumário com âncoras e as seções.
 * O texto fica em data/legal.ts.
 */
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ATUALIZADO_EM, privacidade, termos } from '@/data/legal'
import { useCookies } from '@/composables/useCookies'

const route = useRoute()
const ehTermos = computed(() => route.name === 'termos')
const secoes = computed(() => (ehTermos.value ? termos : privacidade))
const titulo = computed(() => (ehTermos.value ? 'Termos de uso' : 'Política de privacidade'))
const { reabrir } = useCookies()
</script>

<template>
  <article class="page legal">
    <div class="container legal-grid">
      <header class="legal-topo">
        <p class="legal-data">Atualizado em {{ ATUALIZADO_EM }}</p>
        <h1 class="legal-titulo">{{ titulo }}</h1>
        <p class="legal-lead">
          {{ ehTermos ? 'As regras para usar a Sala, em português simples.' : 'Que dados a Sala guarda, para quê e o que você pode fazer com eles.' }}
        </p>
        <nav class="legal-troca" aria-label="Documentos">
          <RouterLink to="/termos" class="legal-aba">Termos de uso</RouterLink>
          <RouterLink to="/privacidade" class="legal-aba">Privacidade</RouterLink>
        </nav>
      </header>

      <nav class="legal-sumario" aria-label="Nesta página">
        <p class="legal-sumario-titulo">Nesta página</p>
        <ol role="list">
          <li v-for="s in secoes" :key="s.id"><a :href="`#${s.id}`">{{ s.titulo }}</a></li>
        </ol>
      </nav>

      <div class="legal-corpo">
        <section v-for="(s, i) in secoes" :id="s.id" :key="s.id" class="legal-secao">
          <h2><span class="legal-n" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>{{ s.titulo }}</h2>
          <p v-for="p in s.paragrafos" :key="p">{{ p }}</p>
          <ul v-if="s.itens" role="list">
            <li v-for="it in s.itens" :key="it">{{ it }}</li>
          </ul>
          <button v-if="s.id === 'cookies'" type="button" class="legal-botao" @click="reabrir">Mudar minha escolha de cookies</button>
        </section>
      </div>
    </div>
  </article>
</template>

<style scoped>
@layer components {
  .legal { padding-block-end: var(--space-section); }
  .legal-grid { display: grid; gap: var(--space-12); }
  .legal-topo { display: grid; gap: var(--space-4); justify-items: start; max-inline-size: 48rem; }
  .legal-data { color: var(--color-text-muted); font: 600 var(--text-xs) / 1.4 var(--font-mono); letter-spacing: 0.12em; text-transform: uppercase; }
  .legal-titulo { font-size: clamp(2.6rem, 1.6rem + 4vw, 5rem); line-height: 0.95; letter-spacing: -0.045em; }
  .legal-lead { color: var(--color-text-muted); font-size: var(--text-lg); }
  .legal-troca { display: flex; gap: var(--space-2); margin-block-start: var(--space-2); }
  .legal-aba { padding: 0.55rem var(--space-4); border: 1px solid var(--color-line); border-radius: var(--radius-full); color: var(--color-text-muted); font-weight: 600; font-size: var(--text-sm); text-decoration: none; }
  .legal-aba.router-link-exact-active { border-color: var(--color-accent); background: color-mix(in srgb, var(--color-accent) 16%, transparent); color: var(--color-text); }

  .legal-sumario { display: grid; gap: var(--space-3); align-self: start; }
  .legal-sumario-titulo { color: var(--color-text-muted); font: 600 var(--text-xs) / 1.4 var(--font-mono); letter-spacing: 0.12em; text-transform: uppercase; }
  .legal-sumario ol { display: grid; gap: var(--space-2); padding: 0; margin: 0; list-style: none; }
  .legal-sumario a { color: var(--color-text-muted); font-size: var(--text-sm); text-decoration: none; }
  @media (hover: hover) { .legal-sumario a:hover { color: var(--color-accent-text); } }

  .legal-corpo { display: grid; gap: var(--space-12); max-inline-size: 46rem; }
  .legal-secao { display: grid; gap: var(--space-4); scroll-margin-block-start: calc(var(--header-h) + var(--space-8)); }
  .legal-secao h2 { display: flex; align-items: baseline; gap: var(--space-3); font-size: var(--text-xl); letter-spacing: -0.03em; }
  .legal-n { color: var(--color-accent-text); font: 600 var(--text-sm) / 1 var(--font-mono); }
  .legal-secao p, .legal-secao li { color: var(--color-text-muted); line-height: 1.65; }
  .legal-secao ul { display: grid; gap: var(--space-2); padding: 0; margin: 0; list-style: none; }
  .legal-secao li { position: relative; padding-inline-start: var(--space-6); }
  .legal-secao li::before { content: ""; position: absolute; inset: 0.7em auto auto 0.35rem; inline-size: 0.45rem; aspect-ratio: 1; border-radius: 50%; background: var(--color-accent); }
  .legal-botao { justify-self: start; padding: 0.65rem var(--space-4); border: 1px solid var(--color-accent); border-radius: var(--radius-sm); background: transparent; color: var(--color-accent-text); font-weight: 700; font-size: var(--text-sm); cursor: pointer; }

  @media (width >= 64rem) {
    .legal-grid { grid-template-columns: 16rem minmax(0, 1fr); column-gap: var(--space-16); }
    .legal-topo { grid-column: 1 / -1; }
    .legal-sumario { position: sticky; inset-block-start: calc(var(--header-h) + var(--space-8)); }
  }
}
</style>
