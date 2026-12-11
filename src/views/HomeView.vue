<script setup lang="ts">
/**
 * Página inicial: topo com foto e véu cinza, faixa corrida, "do código à nota" (passos com a janela
 * do app que troca ao rolar), para quem é, provas, faixa de foto e perguntas. O convite final fica no rodapé.
 */
import HeroSection from '@/components/sections/HeroSection.vue'
import ComoFunciona from '@/components/sections/ComoFunciona.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import MarqueeStrip from '@/components/ui/MarqueeStrip.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { home } from '@/data/content'
import { useAuthStore } from '@/stores/auth'

defineProps<{ ready: boolean }>()
const auth = useAuthStore()
</script>

<template>
  <div class="home">
    <HeroSection
      :ready="ready"
      v-bind="home.hero"
      :primary="auth.isLoggedIn ? { label: 'Ir para minhas turmas', to: '/turmas' } : home.hero.primary"
      scroll-to="#como-funciona"
    />
    <MarqueeStrip :items="home.marquee" />

    <ComoFunciona :passos="home.passos" />

    <!-- Para quem -->
    <section class="section section--alt">
      <div class="container publicos-wrap">
        <SectionHeading align="center" title="Feito para os dois lados da" highlight="sala" />
        <div class="publicos">
          <article v-for="p in home.publicos" :key="p.quem" class="publico" data-fade>
            <figure class="publico-foto">
              <img :src="p.foto.src" :alt="p.foto.alt" loading="lazy" decoding="async" />
              <figcaption class="publico-capa">
                <span class="publico-quem">{{ p.quem }}</span>
                <h3 class="publico-titulo">{{ p.titulo }}</h3>
              </figcaption>
            </figure>
            <ul role="list" class="publico-itens">
              <li v-for="item in p.itens" :key="item"><span class="publico-check"><AppIcon name="check" /></span>{{ item }}</li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <!-- Provas -->
    <section id="provas" class="section">
      <div class="container prova">
        <figure class="prova-foto" data-fade>
          <img :src="home.prova.foto.src" :alt="home.prova.foto.alt" :width="home.prova.foto.width" :height="home.prova.foto.height" loading="lazy" decoding="async" />
          <div class="prova-cartao" aria-hidden="true">
            <div class="prova-cartao-topo">
              <b>Prova 1 · Componentes</b>
              <span class="prova-relogio"><AppIcon name="clock" /> 38:12</span>
            </div>
            <span class="prova-barra"><span /></span>
            <p class="prova-q">Qual diretiva repete elementos?</p>
            <span class="prova-alt">A · v-if</span>
            <span class="prova-alt" data-on>B · v-for</span>
            <span class="prova-alt">C · v-model</span>
            <p class="prova-cadeado"><AppIcon name="lock" /> O gabarito só aparece depois do resultado.</p>
          </div>
        </figure>
        <div class="prova-texto">
          <SectionHeading title="Ninguém espia a" highlight="resposta" lead="Prova com tempo, ordem embaralhada e correção automática. E o gabarito nunca chega no navegador do aluno antes da hora." />
          <ul class="pontos" role="list">
            <li v-for="p in home.prova.pontos" :key="p.titulo" class="ponto" data-fade>
              <span class="ponto-ico"><AppIcon :name="p.icone" /></span>
              <strong>{{ p.titulo }}</strong>
              <span class="muted">{{ p.texto }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Faixa de foto -->
    <section class="faixa" aria-label="De onde veio">
      <img :src="home.turma.foto.src" :alt="home.turma.foto.alt" loading="lazy" decoding="async" class="faixa-foto" data-parallax="0.08" />
      <div class="faixa-veu" />
      <p class="container faixa-frase" data-fade>{{ home.turma.frase }}</p>
    </section>

    <!-- Perguntas -->
    <section id="perguntas" class="section">
      <div class="container faq">
        <SectionHeading align="center" title="Perguntas de quem" highlight="ainda não usa" />
        <div class="faq-lista">
          <details v-for="q in home.perguntas" :key="q.p" class="faq-item">
            <summary>{{ q.p }}<span class="faq-mais" aria-hidden="true" /></summary>
            <p class="muted">{{ q.r }}</p>
          </details>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
@layer components {
  /* Para quem */
  .publicos-wrap { display: grid; gap: var(--space-12); }
  .publicos { display: grid; gap: var(--space-8); }
  .publico { display: grid; gap: var(--space-6); align-content: start; }
  .publico-foto { position: relative; margin: 0; overflow: hidden; border-radius: var(--radius-lg); background: var(--color-surface-2); }
  .publico-foto img { inline-size: 100%; aspect-ratio: 4 / 3; object-fit: cover; filter: saturate(0.85); transition: scale 1.2s var(--ease-soft); }
  .publico-foto::after { content: ""; position: absolute; inset: 0; background: linear-gradient(0deg, oklch(12% 0.01 260 / 0.9), transparent 60%); }
  @media (hover: hover) { .publico:hover .publico-foto img { scale: 1.04; } }
  .publico-capa { position: absolute; inset: auto 0 0; z-index: 1; display: grid; gap: var(--space-2); padding: var(--space-6); color: oklch(97% 0.005 85); }
  .publico-quem { inline-size: fit-content; padding: 0.3rem 0.75rem; border-radius: var(--radius-full); background: oklch(100% 0 0 / 0.14); backdrop-filter: blur(8px); font-size: var(--text-xs); font-weight: 700; }
  .publico-titulo { max-inline-size: 20ch; font-size: clamp(1.5rem, 1rem + 1.4vw, 2.2rem); letter-spacing: -0.035em; line-height: 1.02; }
  .publico-itens { display: grid; gap: var(--space-3); padding-inline: var(--space-2); }
  .publico-itens li { display: flex; align-items: center; gap: var(--space-3); }
  .publico-check { display: grid; place-items: center; flex: none; inline-size: 1.6rem; aspect-ratio: 1; border-radius: 50%; background: color-mix(in oklch, var(--color-accent) 18%, transparent); color: var(--color-accent-text); }
  .publico-check :deep(svg) { inline-size: 0.9rem; }
  @media (width >= 48rem) {
    .publicos { grid-template-columns: 1fr 1fr; gap: var(--space-8); }
    .publico-itens { grid-template-columns: 1fr 1fr; gap: var(--space-3) var(--space-6); }
    .publico-itens li { align-items: flex-start; font-size: var(--text-sm); }
  }

  /* Provas */
  .prova { display: grid; gap: var(--space-12); align-items: center; }
  .prova-foto { position: relative; margin: 0; padding-block-end: var(--space-12); }
  .prova-foto img { inline-size: 88%; block-size: auto; aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--radius-lg); filter: saturate(0.85); background: var(--color-surface-2); }
  .prova-cartao {
    position: absolute; inset: auto 0 0 auto; display: grid; gap: var(--space-2); inline-size: min(78%, 22rem);
    padding: var(--space-4); border: var(--line); border-radius: var(--radius-md); background: var(--color-surface);
    box-shadow: 0 30px 60px -25px oklch(0% 0 0 / 0.6); font-size: var(--text-sm);
  }
  .prova-cartao-topo { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .prova-relogio { display: inline-flex; align-items: center; gap: 0.3rem; color: var(--color-accent-text); font: 600 var(--text-sm) / 1 var(--font-mono); }
  .prova-relogio :deep(svg) { inline-size: 0.95rem; }
  .prova-barra { display: block; block-size: 3px; border-radius: 2px; background: var(--color-surface-2); overflow: hidden; }
  .prova-barra span { display: block; inline-size: 18%; block-size: 100%; background: var(--color-accent); }
  .prova-q { margin-block: var(--space-2) var(--space-1); font-weight: 700; }
  .prova-alt { padding: 0.5rem var(--space-3); border: var(--line); border-radius: var(--radius-sm); background: var(--color-bg); }
  .prova-alt[data-on] { border-color: var(--color-accent); background: color-mix(in oklch, var(--color-accent) 14%, var(--color-bg)); }
  .prova-cadeado { display: flex; align-items: center; gap: var(--space-2); margin-block-start: var(--space-2); color: var(--color-text-muted); font-size: var(--text-xs); }
  .prova-cadeado :deep(svg) { inline-size: 0.9rem; color: var(--color-accent-text); }
  .prova-texto { display: grid; gap: var(--space-8); }
  .pontos { display: grid; gap: var(--space-3); }
  .ponto { display: grid; grid-template-columns: auto 1fr; gap: var(--space-1) var(--space-4); padding: var(--space-4); border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); }
  .ponto-ico { grid-row: span 2; display: grid; place-items: center; inline-size: 2.4rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: color-mix(in oklch, var(--color-accent) 16%, transparent); color: var(--color-accent-text); }
  .ponto strong { font: 700 var(--text-md) / 1.25 var(--font-display); letter-spacing: -0.02em; }
  .ponto .muted { font-size: var(--text-sm); }
  @media (width >= 48rem) { .pontos { grid-template-columns: 1fr 1fr; } .ponto { grid-template-columns: 1fr; } .ponto-ico { grid-row: auto; margin-block-end: var(--space-2); } }
  @media (width >= 64rem) { .prova { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-16); } }

  /* Faixa de foto */
  .faixa { position: relative; display: grid; place-items: center; min-block-size: clamp(20rem, 45vw, 32rem); overflow: clip; background: var(--color-surface-2); }
  .faixa-foto { position: absolute; inset: -8% 0; inline-size: 100%; block-size: 116%; object-fit: cover; filter: saturate(0.75); }
  .faixa-veu { position: absolute; inset: 0; background: oklch(14% 0.02 260 / 0.62); }
  .faixa-frase {
    position: relative; max-inline-size: 24ch; margin-inline: auto; padding-block: var(--space-12); text-align: center; text-wrap: balance;
    font: italic 400 clamp(1.8rem, 1.2rem + 2.4vw, 3.4rem) / 1.08 var(--font-serif); color: oklch(97% 0.01 255);
  }

  /* Perguntas */
  .faq { display: grid; gap: var(--space-12); max-inline-size: 52rem; }
  .faq-lista { display: grid; gap: var(--space-3); }
  .faq-item { border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); transition: border-color var(--dur-fast) var(--ease-ui); }
  .faq-item[open] { border-color: color-mix(in oklch, var(--color-accent) 50%, var(--color-line)); }
  .faq-item summary {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding: var(--space-5, 1.25rem) var(--space-6); cursor: pointer; list-style: none;
    font: 700 var(--text-md) / 1.3 var(--font-display); letter-spacing: -0.01em;
  }
  .faq-item summary::-webkit-details-marker { display: none; }
  .faq-mais { position: relative; flex: none; inline-size: 1rem; aspect-ratio: 1; }
  .faq-mais::before, .faq-mais::after { content: ""; position: absolute; inset: 50% 0 auto; block-size: 2px; translate: 0 -50%; background: var(--color-accent); transition: rotate var(--dur-base) var(--ease-soft); }
  .faq-mais::after { rotate: 90deg; }
  .faq-item[open] .faq-mais::after { rotate: 0deg; }
  .faq-item p { max-inline-size: var(--measure); padding: 0 var(--space-6) var(--space-6); }
}
</style>
