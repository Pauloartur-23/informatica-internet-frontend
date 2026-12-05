<script setup lang="ts">
/**
 * Página inicial. Em vez de cards genéricos, mostra o produto de verdade: prévias das telas
 * (código da turma, entrar, mural), as atividades de exemplo montadas com os mesmos blocos do app,
 * fotos de quem usa e as perguntas que todo professor faz.
 */
import { computed, ref } from 'vue'
import HeroSection from '@/components/sections/HeroSection.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import MarqueeStrip from '@/components/ui/MarqueeStrip.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import BlocoView from '@/components/blocos/BlocoView.vue'
import { exemplos, home } from '@/data/content'
import { useAuthStore } from '@/stores/auth'

defineProps<{ ready: boolean }>()
const auth = useAuthStore()

const tipo = ref<(typeof exemplos)[number]['id']>('material')
const exemplo = computed(() => exemplos.find((e) => e.id === tipo.value)!)
const respostas = ref<Record<string, unknown>>({})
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

    <!-- Como funciona: três passos, cada um com a tela de verdade ao lado -->
    <section id="como-funciona" class="section">
      <div class="container como">
        <div class="como-cabeca">
          <SectionHeading eyebrow="Como funciona" title="Do código da turma à" highlight="nota" lead="Três passos. Nenhum formulário de matrícula." />
        </div>
        <ol class="passos" role="list">
          <li v-for="(p, i) in home.passos" :key="p.n" class="passo" data-fade>
            <div class="passo-texto">
              <span class="passo-n" aria-hidden="true">{{ p.n }}</span>
              <h3 class="passo-titulo">{{ p.titulo }}</h3>
              <p class="muted">{{ p.texto }}</p>
            </div>

            <div class="tela" aria-hidden="true">
              <!-- 1. A turma criada, com o código -->
              <div v-if="i === 0" class="tela-turma">
                <div class="mini-capa"><span class="serif">3B</span></div>
                <div class="mini-info">
                  <span class="label">Você dá aula · Vue e Django</span>
                  <strong>3º B · Desenvolvimento Web</strong>
                  <span class="mini-codigo">GR9-V9V <AppIcon name="copy" /></span>
                </div>
              </div>
              <!-- 2. O aluno digitando o código -->
              <div v-else-if="i === 1" class="tela-entrar">
                <span class="label muted">Código da turma</span>
                <span class="mini-input">GR9-V9<span class="cursor" /></span>
                <span class="mini-botao">Entrar na turma</span>
              </div>
              <!-- 3. O mural com o que vence primeiro -->
              <ul v-else class="tela-mural" role="list">
                <li><span class="mini-ico prova"><AppIcon name="checkSquare" /></span><span><strong>Prova 1 · Componentes</strong><span class="muted">abre amanhã, 19h</span></span></li>
                <li><span class="mini-ico"><AppIcon name="edit" /></span><span><strong>Lista 1 · Props e emits</strong><span class="muted">18 de 24 entregaram</span></span></li>
                <li><span class="mini-ico"><AppIcon name="bell" /></span><span><strong>Aviso fixado</strong><span class="muted">Revisem a aula de rotas!</span></span></li>
              </ul>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- Para quem -->
    <section class="section section--alt">
      <div class="container publicos">
        <article v-for="p in home.publicos" :key="p.quem" class="publico" data-fade>
          <figure class="publico-foto">
            <img :src="p.foto.src" :alt="p.foto.alt" loading="lazy" decoding="async" />
          </figure>
          <div class="publico-texto">
            <p class="label accent">{{ p.quem }}</p>
            <h3 class="publico-titulo">{{ p.titulo }}</h3>
            <ul role="list" class="publico-itens">
              <li v-for="item in p.itens" :key="item"><AppIcon name="check" /> {{ item }}</li>
            </ul>
          </div>
        </article>
      </div>
    </section>

    <!-- Tipos de atividade: exemplo de verdade, montado com os blocos do app -->
    <section id="atividades" class="section">
      <div class="container tipos">
        <div class="tipos-cabeca">
          <SectionHeading eyebrow="Tipos de atividade" reveal="block">
            <template #title>Aula, tarefa e prova, <mark>montadas em blocos</mark></template>
            <template #lead>Texto, código, vídeo, galeria, passo a passo e questões. Escolha um tipo e veja como o aluno recebe.</template>
          </SectionHeading>
          <div class="tipos-chips" role="tablist" aria-label="Exemplos de atividade">
            <button
              v-for="e in exemplos" :key="e.id" type="button" role="tab" class="tipo-chip"
              :aria-selected="tipo === e.id" :aria-controls="`exemplo-${e.id}`" @click="tipo = e.id"
            >
              <AppIcon :name="e.id === 'prova' ? 'checkSquare' : e.id === 'tarefa' ? 'edit' : 'book'" /> {{ e.nome }}
            </button>
          </div>
          <p class="label muted tipos-nota">21 tipos de bloco · 4 tipos de questão</p>
        </div>

        <div :id="`exemplo-${exemplo.id}`" class="janela" role="tabpanel" data-fade>
          <div class="janela-barra" aria-hidden="true"><i /><i /><i /><span class="label muted">sala / 3º B / atividades</span></div>
          <Transition name="troca" mode="out-in">
            <div :key="exemplo.id" class="janela-corpo">
              <div v-if="exemplo.id === 'prova'" class="mini-relogio"><span class="label">Tempo</span><strong class="num">38:12</strong><span class="mini-barra"><span /></span></div>
              <p class="label accent">{{ exemplo.nome }} · {{ exemplo.meta }}</p>
              <h3 class="janela-titulo">{{ exemplo.titulo }}</h3>
              <BlocoView
                v-for="(b, i) in exemplo.blocos" :key="b.id" v-model:resposta="respostas[String(b.id)]" :bloco="b"
                :numero="b.tipo === 'question' ? i + 1 : undefined" respondendo
              />
            </div>
          </Transition>
        </div>
      </div>
    </section>

    <!-- Provas -->
    <section id="provas" class="section section--alt">
      <div class="container prova">
        <figure class="prova-foto" data-fade>
          <img :src="home.prova.foto.src" :alt="home.prova.foto.alt" :width="home.prova.foto.width" :height="home.prova.foto.height" loading="lazy" decoding="async" />
          <div class="prova-selo" aria-hidden="true">
            <AppIcon name="lock" />
            <span><strong>Gabarito protegido</strong><span class="muted">só aparece depois do resultado</span></span>
          </div>
        </figure>
        <div class="prova-texto">
          <SectionHeading eyebrow="Provas" title="Ninguém espia a" highlight="resposta" />
          <dl class="pontos">
            <div v-for="(p, i) in home.prova.pontos" :key="p.titulo" class="ponto" data-fade>
              <span class="ponto-n" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
              <dt>{{ p.titulo }}</dt>
              <dd class="muted">{{ p.texto }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <!-- Faixa de foto -->
    <section class="faixa" aria-label="De onde veio">
      <img :src="home.turma.foto.src" :alt="home.turma.foto.alt" loading="lazy" decoding="async" class="faixa-foto" data-parallax="0.08" />
      <div class="faixa-veu" />
      <p class="container faixa-frase" data-fade><span class="faixa-sinal" aria-hidden="true">§</span>{{ home.turma.frase }}</p>
    </section>

    <!-- Perguntas -->
    <section class="section">
      <div class="container faq">
        <SectionHeading eyebrow="Perguntas" title="O que todo professor" highlight="pergunta" />
        <div class="faq-lista">
          <details v-for="q in home.perguntas" :key="q.p" class="faq-item">
            <summary>{{ q.p }}<span class="faq-mais" aria-hidden="true" /></summary>
            <p class="muted">{{ q.r }}</p>
          </details>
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
  /* Como funciona */
  .como { display: grid; gap: var(--space-12); }
  .passos { display: grid; gap: var(--space-6); counter-reset: none; }
  .passo { display: grid; gap: var(--space-6); align-items: center; padding-block: var(--space-8); border-block-start: var(--line); }
  .passo-texto { display: grid; gap: var(--space-3); align-content: start; }
  .passo-n { font: italic 400 clamp(3rem, 2rem + 3vw, 5rem) / 0.8 var(--font-serif); color: var(--color-accent-text); }
  .passo-titulo { font-size: var(--text-xl); letter-spacing: -0.035em; line-height: 1; }
  .tela {
    position: relative; display: grid; padding: var(--space-6); border: var(--line); border-radius: var(--radius-lg);
    background: radial-gradient(120% 120% at 100% 0%, color-mix(in oklch, var(--color-accent) 14%, transparent), transparent 55%), var(--color-surface);
    box-shadow: 0 30px 60px -30px oklch(0% 0 0 / 0.6);
  }
  .tela-turma { display: grid; grid-template-columns: auto 1fr; gap: var(--space-4); align-items: center; }
  .mini-capa {
    display: grid; place-items: end start; inline-size: 6rem; aspect-ratio: 4 / 5; padding: var(--space-2); border-radius: var(--radius-md); overflow: hidden;
    background: repeating-linear-gradient(to bottom, transparent 0 13px, oklch(100% 0 0 / 0.12) 13px 14px), linear-gradient(160deg, oklch(55% 0.17 255), oklch(28% 0.1 265));
    color: oklch(95% 0.03 255); font-size: 2.6rem; line-height: 1;
  }
  .mini-info { display: grid; gap: var(--space-2); }
  .mini-info .label { color: var(--color-text-muted); }
  .mini-codigo {
    display: inline-flex; align-items: center; gap: var(--space-2); inline-size: fit-content; padding: var(--space-2) var(--space-3);
    border: 1px dashed color-mix(in oklch, var(--color-accent) 60%, transparent); border-radius: var(--radius-sm);
    color: var(--color-accent-text); font: 600 var(--text-lg) / 1 var(--font-mono); letter-spacing: 0.12em;
  }
  .tela-entrar { display: grid; gap: var(--space-3); }
  .mini-input { display: flex; align-items: center; justify-content: center; block-size: 4rem; border: var(--line); border-radius: var(--radius-md); background: var(--color-bg); font: 600 var(--text-xl) / 1 var(--font-mono); letter-spacing: 0.2em; }
  .cursor { inline-size: 2px; block-size: 1.4em; margin-inline-start: 2px; background: var(--color-accent); animation: piscar 1s steps(1) infinite; }
  @keyframes piscar { 50% { opacity: 0; } }
  .mini-botao { justify-self: end; padding: var(--space-3) var(--space-4); border-radius: var(--radius-sm); background: var(--color-accent); color: var(--color-on-accent); font-weight: 700; font-size: var(--text-sm); }
  .tela-mural { display: grid; gap: var(--space-2); }
  .tela-mural li { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: var(--space-3); padding: var(--space-3); border: var(--line); border-radius: var(--radius-md); background: var(--color-bg); }
  .tela-mural li > span:last-child { display: grid; gap: 2px; font-size: var(--text-sm); }
  .mini-ico { display: grid; place-items: center; inline-size: 2.25rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-text-muted); }
  .mini-ico.prova { background: color-mix(in oklch, var(--color-accent) 22%, transparent); color: var(--color-accent-text); }
  @media (width >= 64rem) {
    .como { grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: var(--space-16); align-items: start; }
    .como-cabeca { position: sticky; inset-block-start: calc(var(--header-h) + var(--space-8)); }
    .passo { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: var(--space-8); }
  }

  /* Para quem */
  .publicos { display: grid; gap: var(--space-8); }
  .publico { display: grid; gap: var(--space-6); align-content: start; }
  .publico-foto { margin: 0; border-radius: var(--radius-lg); overflow: hidden; }
  .publico-foto img { inline-size: 100%; aspect-ratio: 4 / 3; object-fit: cover; filter: saturate(0.85); transition: scale 1.2s var(--ease-soft); }
  @media (hover: hover) { .publico:hover .publico-foto img { scale: 1.04; } }
  .publico-texto { display: grid; gap: var(--space-4); }
  .publico-titulo { max-inline-size: 18ch; font-size: var(--text-xl); letter-spacing: -0.035em; line-height: 1; }
  .publico-itens { display: grid; gap: var(--space-2); }
  .publico-itens li { display: flex; align-items: center; gap: var(--space-3); color: var(--color-text-muted); }
  .publico-itens :deep(svg) { color: var(--color-accent-text); flex: none; }
  @media (width >= 48rem) {
    .publicos { grid-template-columns: 1fr 1fr; gap: var(--space-12); }
    .publico:nth-child(2) { margin-block-start: var(--space-24); }
  }

  /* Tipos de atividade */
  .tipos { display: grid; gap: var(--space-12); align-items: start; }
  .tipos-cabeca { display: grid; gap: var(--space-6); align-content: start; }
  .tipos-chips { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .tipo-chip { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.75rem; padding: 0 var(--space-4); border: var(--line); border-radius: var(--radius-full); font-weight: 600; transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui); }
  .tipo-chip[aria-selected="true"] { border-color: var(--color-accent); background: var(--color-accent); color: var(--color-on-accent); }
  .janela { border: var(--line); border-radius: var(--radius-lg); overflow: hidden; background: var(--color-bg); box-shadow: 0 40px 80px -40px oklch(0% 0 0 / 0.7); }
  .janela-barra { display: flex; align-items: center; gap: 6px; padding: var(--space-3) var(--space-4); border-block-end: var(--line); background: var(--color-surface); }
  .janela-barra i { inline-size: 10px; aspect-ratio: 1; border-radius: 50%; background: var(--color-surface-2); }
  .janela-barra .label { margin-inline-start: var(--space-3); }
  .janela-corpo { display: grid; gap: var(--space-4); padding: var(--space-6); min-block-size: 24rem; align-content: start; }
  .janela-titulo { font-size: var(--text-lg); letter-spacing: -0.03em; }
  .mini-relogio { display: grid; grid-template-columns: auto auto 1fr; align-items: center; gap: var(--space-3); padding: var(--space-2) var(--space-4); border: var(--line); border-radius: var(--radius-full); }
  .mini-relogio strong { font: 600 var(--text-md) / 1 var(--font-mono); }
  .mini-barra { block-size: 4px; border-radius: 2px; background: var(--color-surface-2); overflow: hidden; }
  .mini-barra span { display: block; inline-size: 5%; block-size: 100%; background: var(--color-accent); }
  .troca-enter-active, .troca-leave-active { transition: opacity 0.25s ease, translate 0.35s var(--ease-soft); }
  .troca-enter-from { opacity: 0; translate: 0 10px; }
  .troca-leave-to { opacity: 0; translate: 0 -6px; }
  @media (width >= 64rem) {
    .tipos { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-16); }
    .tipos-cabeca { position: sticky; inset-block-start: calc(var(--header-h) + var(--space-8)); }
  }

  /* Provas */
  .prova { display: grid; gap: var(--space-12); align-items: center; }
  .prova-foto { position: relative; margin: 0; }
  .prova-foto img { inline-size: 100%; block-size: auto; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius-lg); filter: saturate(0.85); }
  .prova-selo {
    position: absolute; inset: auto auto var(--space-6) var(--space-6); display: grid; grid-template-columns: auto 1fr; align-items: center; gap: var(--space-3);
    padding: var(--space-3) var(--space-4); border: 1px solid oklch(100% 0 0 / 0.14); border-radius: var(--radius-md);
    background: oklch(15% 0.02 255 / 0.7); backdrop-filter: blur(12px); color: oklch(96% 0.01 255);
  }
  .prova-selo > span { display: grid; gap: 2px; font-size: var(--text-sm); }
  .prova-selo .muted { color: oklch(85% 0.02 255 / 0.75); }
  .prova-selo :deep(svg) { color: oklch(78% 0.14 255); }
  .prova-texto { display: grid; gap: var(--space-8); }
  .pontos { display: grid; gap: 0; margin: 0; }
  .ponto { display: grid; grid-template-columns: 2.5rem 1fr; gap: var(--space-1) var(--space-3); padding-block: var(--space-4); border-block-start: var(--line); }
  .ponto-n { grid-row: span 2; font: 500 var(--text-xs) / 1.6 var(--font-mono); color: var(--color-accent-text); }
  .ponto dt { font: 700 var(--text-md) / 1.2 var(--font-display); letter-spacing: -0.02em; }
  .ponto dd { margin: 0; }
  @media (width >= 64rem) { .prova { grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: var(--space-16); } }

  /* Faixa de foto */
  .faixa { position: relative; display: grid; align-items: end; min-block-size: clamp(22rem, 55vw, 38rem); overflow: clip; }
  .faixa-foto { position: absolute; inset: -8% 0; inline-size: 100%; block-size: 116%; object-fit: cover; filter: saturate(0.8); }
  .faixa-veu { position: absolute; inset: 0; background: linear-gradient(to top, oklch(12% 0.03 255 / 0.92), oklch(12% 0.03 255 / 0.15) 70%), linear-gradient(90deg, oklch(40% 0.15 255 / 0.35), transparent 60%); }
  .faixa-frase {
    position: relative; display: flex; gap: var(--space-4); padding-block: var(--space-12);
    max-inline-size: 24ch; margin-inline: 0; font: italic 400 clamp(1.8rem, 1.2rem + 2.4vw, 3.4rem) / 1.05 var(--font-serif); color: oklch(97% 0.01 255);
  }
  .faixa-frase { max-inline-size: none; }
  .faixa-frase::after { content: none; }
  .faixa-sinal { color: oklch(75% 0.15 255); }

  /* Perguntas */
  .faq { display: grid; gap: var(--space-12); }
  .faq-lista { display: grid; border-block-end: var(--line); }
  .faq-item { border-block-start: var(--line); }
  .faq-item summary {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding-block: var(--space-6); cursor: pointer; list-style: none;
    font: 700 var(--text-lg) / 1.2 var(--font-display); letter-spacing: -0.02em;
  }
  .faq-item summary::-webkit-details-marker { display: none; }
  .faq-mais { position: relative; flex: none; inline-size: 1.25rem; aspect-ratio: 1; }
  .faq-mais::before, .faq-mais::after { content: ""; position: absolute; inset: 50% 0 auto; block-size: 2px; background: var(--color-accent); transition: rotate var(--dur-base) var(--ease-soft); }
  .faq-mais::after { rotate: 90deg; }
  .faq-item[open] .faq-mais::after { rotate: 0deg; }
  .faq-item p { max-inline-size: var(--measure); padding-block-end: var(--space-6); }
  @media (width >= 64rem) { .faq { grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: var(--space-16); } }
}
</style>
