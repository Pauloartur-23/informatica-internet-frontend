<script setup lang="ts">
/**
 * Página inicial: topo com foto e véu cinza, faixa corrida, "do código à nota" (passos com a janela
 * do app que troca ao rolar), provas, faixa de foto e perguntas. O convite final fica no rodapé.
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
  <div class="home" :data-ilustracao="home.ilustracao || undefined">
    <HeroSection
      :ready="ready"
      v-bind="home.hero"
      :ilustracao="home.ilustracao"
      :primary="auth.isLoggedIn ? { label: 'Ir para minhas turmas', to: '/turmas' } : home.hero.primary"
      scroll-to="#como-funciona"
    />
    <MarqueeStrip :items="home.marquee" />

    <ComoFunciona :passos="home.passos" />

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
      <img :src="home.turma.foto.src" alt="" loading="lazy" decoding="async" class="faixa-foto faixa-desfoque" aria-hidden="true" />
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
  .faixa-foto { position: absolute; inset: -8% 0; inline-size: 100%; block-size: 116%; object-fit: cover; }
  .faixa { min-block-size: clamp(24rem, 52vw, 38rem); background: var(--color-bg); }
  /* Cópia desfocada nas bordas de cima e de baixo, para a foto emendar no cinza escuro das seções vizinhas */
  .faixa-desfoque {
    filter: blur(22px) saturate(0.6); scale: 1.06;
    mask-image: linear-gradient(180deg, #000 0%, transparent 22%, transparent 86%, #000 100%);
    -webkit-mask-image: linear-gradient(180deg, #000 0%, transparent 22%, transparent 86%, #000 100%);
  }
  .faixa-veu {
    position: absolute; inset: 0;
    background:
      linear-gradient(180deg, var(--color-bg) 0%, transparent 18%, transparent 84%, var(--color-bg) 100%),
      oklch(14% 0.02 260 / 0.35);
  }
  .faixa-frase {
    position: relative; max-inline-size: 24ch; margin-inline: auto; padding-block: var(--space-12); text-align: center; text-wrap: balance;
    font: italic 400 clamp(1.8rem, 1.2rem + 2.4vw, 3.4rem) / 1.08 var(--font-serif); color: oklch(97% 0.01 255);
    align-self: start; padding-block: clamp(4rem, 7vw, 6.5rem) var(--space-6);
  }
  @media (width < 48rem) {
    .faixa { min-block-size: 34rem; }
    .faixa-foto { object-position: center 85%; }
    .faixa-frase { padding-block-start: var(--space-12); font-size: 1.6rem; }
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

  /* Modo ilustração: desenhos com fundo transparente, mostrados inteiros e sem véu */
  .home[data-ilustracao] .prova-foto { display: grid; place-items: center; padding: 0; }
  .home[data-ilustracao] .prova-foto::before {
    content: ""; position: absolute; inset: 8% 6%; z-index: -1; border-radius: 50%;
    background: radial-gradient(closest-side, color-mix(in oklch, var(--color-accent) 30%, transparent), transparent);
  }
  .home[data-ilustracao] .prova-foto img {
    inline-size: min(100%, 30rem); aspect-ratio: auto; object-fit: contain; border-radius: 0; background: none;
    filter: drop-shadow(0 24px 40px oklch(10% 0.05 260 / 0.45));
  }
  .home[data-ilustracao] .prova-cartao { display: none; }

  .home[data-ilustracao] .faixa {
    min-block-size: 0; gap: var(--space-8); padding-block: var(--space-16) var(--space-12);
    background: radial-gradient(50% 60% at 50% 70%, color-mix(in oklch, var(--color-accent) 22%, transparent), transparent 70%), var(--color-bg);
  }
  .home[data-ilustracao] .faixa-desfoque, .home[data-ilustracao] .faixa-veu { display: none; }
  .home[data-ilustracao] .faixa-frase { order: -1; align-self: auto; padding: 0; }
  .home[data-ilustracao] .faixa-foto {
    position: relative; inset: auto; inline-size: min(92%, 56rem); block-size: auto; object-fit: contain;
    filter: drop-shadow(0 24px 40px oklch(10% 0.05 260 / 0.45));
  }
}
</style>
