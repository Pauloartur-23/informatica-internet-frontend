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
import { RouterLink } from 'vue-router'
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
        <figure class="prova-foto" data-surge>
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
          <SectionHeading title="Ninguém espia" highlight="a resposta" break-before-highlight highlight-style="accent" lead="Prova com tempo, ordem embaralhada e correção automática. E o gabarito nunca chega no navegador do aluno antes da hora." />
          <ul class="pontos" role="list" data-stagger>
            <li v-for="p in home.prova.pontos" :key="p.titulo" class="ponto">
              <span class="ponto-ico"><AppIcon :name="p.icone" /></span>
              <strong>{{ p.titulo }}</strong>
              <span class="muted">{{ p.texto }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- De onde veio: faixa clara com a frase grande -->
    <section class="faixa" aria-label="De onde veio" data-abre>
      <img :src="home.turma.foto.src" :alt="home.turma.foto.alt" loading="lazy" decoding="async" class="faixa-foto" data-surge />
      <img :src="home.turma.foto.src" alt="" loading="lazy" decoding="async" class="faixa-foto faixa-desfoque" aria-hidden="true" />
      <div class="faixa-veu" />
      <figure class="container faixa-citacao" data-fade>
        <span class="faixa-aspas" aria-hidden="true">“</span>
        <blockquote class="faixa-frase">{{ home.turma.frase }}</blockquote>
        <figcaption class="faixa-autor">{{ home.turma.origem }}</figcaption>
      </figure>
    </section>

    <!-- Perguntas -->
    <section id="perguntas" class="section">
      <div class="container faq">
        <div class="faq-lado">
          <SectionHeading title="Perguntas de quem" highlight="ainda não usa" highlight-style="accent" lead="O que professores e alunos mais perguntam antes de criar a conta." />
          <img v-if="home.duvida" :src="home.duvida.src" :alt="home.duvida.alt" :width="home.duvida.width" :height="home.duvida.height" loading="lazy" decoding="async" class="faq-ilustracao" data-surge />
          <div class="faq-cartao" data-fade>
            <strong>Ainda tem dúvida?</strong>
            <p class="muted">Criar a conta leva um minuto e é de graça. Dá para testar tudo numa turma de mentira antes de chamar os alunos.</p>
            <RouterLink :to="auth.isLoggedIn ? '/turmas' : '/cadastro'" class="faq-botao volume volume--cheio">{{ auth.isLoggedIn ? 'Ir para minhas turmas' : 'Criar minha conta' }} <AppIcon name="arrowRight" data-seta /></RouterLink>
          </div>
        </div>
        <div class="faq-lista" data-stagger>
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
  .ponto-ico { grid-row: span 2; display: grid; place-items: center; inline-size: 2.4rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-accent); color: var(--color-on-accent); }
  .ponto strong { font: 700 var(--text-md) / 1.25 var(--font-display); letter-spacing: -0.02em; }
  .ponto .muted { font-size: var(--text-sm); }
  .ponto { transition: translate var(--dur-base) var(--ease-soft), border-color var(--dur-fast) var(--ease-ui), box-shadow var(--dur-base) var(--ease-soft); }
  .ponto-ico { transition: rotate var(--dur-base) var(--ease-soft), scale var(--dur-base) var(--ease-soft), background-color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) {
    .ponto:hover { translate: 0 -4px; border-color: color-mix(in srgb, var(--color-accent) 45%, var(--color-line)); box-shadow: 0 24px 40px -28px color-mix(in srgb, var(--color-accent) 60%, transparent); }
    .ponto:hover .ponto-ico { rotate: -8deg; scale: 1.08; }
  }
  @media (prefers-reduced-motion: reduce) { .ponto, .ponto-ico, .faq-item::details-content, .faq-item p { transition: none; } }
  @media (width >= 48rem) { .pontos { grid-template-columns: 1fr 1fr; } .ponto { grid-template-columns: 1fr; } .ponto-ico { grid-row: auto; margin-block-end: var(--space-2); } }
  @media (width >= 64rem) { .prova { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-16); } }

  /* Menos vão entre as seções da home */
  .home :deep(.section) { padding-block: clamp(4rem, 2rem + 5vw, 7.5rem); }

  /* Faixa clara (tema claro só nesta seção) com a frase grande */
  .faixa { position: relative; display: grid; place-items: center; min-block-size: clamp(24rem, 52vw, 38rem); overflow: clip; background: var(--color-bg); color: var(--color-text); }
  .faixa-foto { position: absolute; inset: -8% 0; inline-size: 100%; block-size: 116%; object-fit: cover; }
  .faixa-desfoque {
    filter: blur(22px) saturate(0.6); scale: 1.06;
    mask-image: linear-gradient(180deg, #000 0%, transparent 22%, transparent 86%, #000 100%);
    -webkit-mask-image: linear-gradient(180deg, #000 0%, transparent 22%, transparent 86%, #000 100%);
  }
  .faixa-veu { position: absolute; inset: 0; background: linear-gradient(180deg, var(--color-bg) 0%, transparent 18%, transparent 84%, var(--color-bg) 100%); }
  .faixa-citacao { position: relative; display: grid; justify-items: center; gap: var(--space-4); margin: 0 auto; text-align: center; align-self: start; padding-block: clamp(4rem, 7vw, 6.5rem) var(--space-6); }
  .faixa-aspas { font: 800 clamp(3.5rem, 2.5rem + 3vw, 5.5rem) / 0.6 var(--font-display); color: oklch(22% 0.08 264); block-size: 0.45em; }
  .faixa-frase {
    margin: 0; max-inline-size: 26ch; text-wrap: balance;
    font: 700 clamp(1.6rem, 1rem + 2vw, 2.9rem) / 1.05 var(--font-display); letter-spacing: -0.035em;
  }
  .faixa-autor { color: oklch(24% 0.06 264 / 0.8); font: 600 var(--text-xs) / 1.4 var(--font-mono); letter-spacing: 0.12em; text-transform: uppercase; }

  /* Perguntas: título, desenho e convite à esquerda; lista à direita */
  .faq { display: grid; gap: var(--space-12); align-items: start; }
  .faq-lado { display: grid; gap: var(--space-8); justify-items: start; }
  .faq-ilustracao { inline-size: min(100%, 24rem); block-size: auto; justify-self: center; animation: flutuar 7s ease-in-out infinite; }
  .faq-cartao { display: grid; gap: var(--space-3); justify-items: start; inline-size: 100%; padding: var(--space-6); border: 1px solid color-mix(in srgb, var(--color-accent) 35%, var(--color-line)); border-radius: var(--radius-lg); background: linear-gradient(150deg, color-mix(in srgb, var(--color-accent) 14%, var(--color-surface)), var(--color-surface)); }
  .faq-cartao { position: relative; overflow: clip; }
  .faq-cartao::before { content: ""; position: absolute; inset: 0 0 auto; block-size: 3px; background: linear-gradient(90deg, var(--color-accent), color-mix(in srgb, var(--color-accent) 30%, transparent)); }
  .faq-cartao strong { font: 700 var(--text-lg) / 1.15 var(--font-display); letter-spacing: -0.02em; }
  .faq-botao { display: inline-flex; align-items: center; gap: var(--space-2); margin-block-start: var(--space-2); padding: 0.7rem var(--space-5, 1.25rem); border-radius: var(--radius-md); font-weight: 700; font-size: var(--text-sm); text-decoration: none; }
  .faq-botao :deep(svg) { inline-size: 1rem; }
  .faq-item summary > .faq-mais { margin-inline-start: auto; }
  .faq-lista { display: grid; gap: var(--space-3); counter-reset: faq; }
  /* Detalhes em azul: número da pergunta, barrinha no cartão aberto, topo azul nos cartões das provas */
  .faq-item { counter-increment: faq; position: relative; overflow: clip; }
  .faq-item summary::before { content: counter(faq, decimal-leading-zero); flex: none; margin-inline-end: calc(var(--space-4) * -0.25); color: var(--color-accent-text); font: 600 var(--text-xs) / 1 var(--font-mono); letter-spacing: 0.08em; }
  .faq-item::before { content: ""; position: absolute; inset-block: 0; inset-inline-start: 0; inline-size: 3px; background: var(--color-accent); scale: 1 0; transform-origin: top; transition: scale var(--dur-base) var(--ease-soft); }
  .faq-item[open]::before { scale: 1 1; }
  .ponto { position: relative; overflow: clip; }
  .ponto::before { content: ""; position: absolute; inset: 0 0 auto; block-size: 3px; background: linear-gradient(90deg, var(--color-accent), color-mix(in srgb, var(--color-accent) 30%, transparent)); }
  /* Barrinha azul em cima dos títulos das seções */
  .home :deep(.heading)::before { content: ""; display: block; inline-size: 3rem; block-size: 4px; border-radius: 2px; margin-block-end: var(--space-4); background: var(--color-accent); }
  .home :deep(.heading[data-align="center"])::before { margin-inline: auto; }
  @media (width >= 64rem) {
    .faq { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-16); }
    .faq-lado { position: sticky; inset-block-start: calc(var(--header-h) + var(--space-8)); }
  }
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
  /* Resposta abre deslizando (onde o navegador permite animar até "auto") */
  .faq-item { interpolate-size: allow-keywords; }
  .faq-item::details-content { block-size: 0; overflow: clip; transition: block-size var(--dur-base) var(--ease-soft), content-visibility var(--dur-base) allow-discrete; }
  .faq-item[open]::details-content { block-size: auto; }
  .faq-item p { opacity: 0; translate: 0 -6px; transition: opacity var(--dur-base) var(--ease-ui), translate var(--dur-base) var(--ease-soft); }
  .faq-item[open] p { opacity: 1; translate: 0 0; }
  .faq-item summary { transition: color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) {
    .faq-item:hover { border-color: color-mix(in srgb, var(--color-accent) 40%, var(--color-line)); }
    .faq-item:hover summary { color: var(--color-accent-text); }
  }

  /* Desenhos flutuando devagar */
  @keyframes flutuar { 50% { translate: 0 -10px; } }
  @media (prefers-reduced-motion: reduce) { .faq-ilustracao, .home[data-ilustracao] .prova-foto img, .home[data-ilustracao] .faixa-foto { animation: none; } }

  /* Modo ilustração: desenhos com fundo transparente, mostrados inteiros e sem véu */
  .home[data-ilustracao] .prova-foto { display: grid; place-items: center; padding: 0; }
  .home[data-ilustracao] .prova-foto img {
    inline-size: min(100%, 30rem); aspect-ratio: auto; object-fit: contain; border-radius: 0; background: none;
    animation: flutuar 6.5s ease-in-out infinite;
  }
  .home[data-ilustracao] .prova-cartao { display: none; }

  .home[data-ilustracao] .faixa {
    min-block-size: 0; gap: var(--space-8); padding-block: var(--space-16) var(--space-12);
    gap: var(--space-6); padding-block: clamp(3rem, 1.5rem + 3.5vw, 5rem);
    background: linear-gradient(135deg, oklch(72% 0.18 250), oklch(56% 0.23 264));
    color: oklch(15% 0.04 264);
  }
  .home[data-ilustracao] .faixa { isolation: isolate; }
  /* Mesmas linhas clarinhas do convite azul do rodapé */
  .home[data-ilustracao] .faixa::before {
    content: ""; position: absolute; inset: 0; z-index: -1; opacity: 0.35; pointer-events: none;
    background: repeating-linear-gradient(180deg, transparent 0 2.1rem, oklch(100% 0 0 / 0.35) 2.1rem calc(2.1rem + 1px));
    mask-image: linear-gradient(90deg, transparent 30%, #000);
  }
  .home[data-ilustracao] .faixa-desfoque, .home[data-ilustracao] .faixa-veu { display: none; }
  /* Computador: frase à esquerda e desenho à direita, para a faixa ficar baixa */
  @media (width >= 64rem) {
    .home[data-ilustracao] .faixa { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); place-items: center; column-gap: var(--space-12); padding-inline: max(var(--gutter), (100% - var(--container)) / 2 + var(--gutter)); }
    .home[data-ilustracao] .faixa-citacao { justify-items: start; text-align: start; margin: 0; padding: 0; inline-size: auto; }
    .home[data-ilustracao] .faixa-foto { order: 2; inline-size: min(100%, 36rem); }
  }
  .home[data-ilustracao] .faixa-citacao { order: -1; align-self: auto; padding: 0; }
  .home[data-ilustracao] .faixa-foto {
    position: relative; inset: auto; inline-size: min(92%, 38rem); block-size: auto; object-fit: contain;
    animation: flutuar 8s ease-in-out infinite;
  }
}
</style>
