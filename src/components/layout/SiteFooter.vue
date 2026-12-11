<script setup lang="ts">
/**
 * Rodapé do site: convite em azul com o código da turma sendo digitado, colunas de links,
 * o nome em pontinhos (se forma com o mouse) e a linha final.
 */
import { RouterLink } from 'vue-router'
import { site } from '@/config/site'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/kit/AppIcon.vue'
import DotWordmark from '@/components/ui/DotWordmark.vue'
import { scrollToTop } from '@/motion/useMotion'
import { ref } from 'vue'

const auth = useAuthStore()
const year = new Date().getFullYear()
const codigo = ['G', 'R', '9', '-', 'V', '9', 'V']
const formado = ref(false)
</script>

<template>
  <footer class="footer">
    <div class="container inner">
      <section class="convite" aria-labelledby="convite-titulo">
        <div class="convite-texto">
          <h2 id="convite-titulo" class="convite-titulo">A próxima aula começa com <em class="serif">um código.</em></h2>
          <p class="convite-lead">Crie a turma agora e passe o código no quadro. Em um minuto os alunos já estão dentro.</p>
          <div class="convite-acoes">
            <RouterLink v-if="auth.isLoggedIn" to="/turmas" class="btn btn--cheio">Ir para minhas turmas <AppIcon name="arrowRight" /></RouterLink>
            <template v-else>
              <RouterLink to="/cadastro" class="btn btn--cheio">Criar minha turma <AppIcon name="arrowRight" /></RouterLink>
              <RouterLink to="/turmas?entrar=1" class="btn btn--linha">Tenho um código</RouterLink>
            </template>
          </div>
        </div>
        <div class="convite-codigo" aria-hidden="true">
          <span class="codigo-rotulo">Código da turma</span>
          <span class="codigo-teclas">
            <span v-for="(c, i) in codigo" :key="i" class="tecla" :data-hifen="c === '-' || undefined" :style="{ '--i': i }">{{ c }}</span>
          </span>
          <span class="codigo-entrar">Entrar na turma <AppIcon name="arrowRight" /></span>
        </div>
      </section>

      <div class="meio">
        <div class="marca-col">
          <p class="brand"><span class="sinal serif" aria-hidden="true">§</span>{{ site.name }}</p>
          <p class="muted">{{ site.tagline }}.</p>
          <p class="muted origem">Nasceu num curso técnico de Informática para Internet, de professor para professor.</p>
        </div>
        <nav v-for="col in site.footer" :key="col.title" class="col" :aria-label="col.title">
          <p class="col-titulo">{{ col.title }}</p>
          <ul role="list">
            <li v-for="link in col.links" :key="link.to"><RouterLink :to="link.to" class="col-link">{{ link.label }}</RouterLink></li>
          </ul>
        </nav>
        <button type="button" class="topo" @click="scrollToTop()">
          <AppIcon name="arrowRight" class="topo-ico" /> Voltar ao topo
        </button>
      </div>

      <div class="quadro" :data-formado="formado || undefined">
        <div class="quadro-topo" aria-hidden="true">
          <span class="giz">Aula 01</span>
          <span class="giz">{{ new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) }}</span>
        </div>
        <DotWordmark :text="site.name" class="quadro-nome" @formado="formado = $event" />
        <p class="quadro-dica" aria-hidden="true">
          <span class="dica-parado">Passe o mouse ou toque no quadro</span>
          <span class="dica-formado">Turma reunida.</span>
        </p>
      </div>

      <div class="bottom">
        <span>© {{ year }} {{ site.name }}</span>
        <span>Feito para professores e alunos</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
@layer components {
  .footer { padding-block: var(--space-16) var(--space-6); border-block-start: var(--line); }
  .inner { display: grid; gap: var(--space-16); }

  /* Convite azul */
  .convite {
    --tinta: oklch(16% 0.03 262);
    position: relative; display: grid; gap: var(--space-8); overflow: hidden; isolation: isolate;
    padding: clamp(1.75rem, 1rem + 3vw, 3.5rem);
    border-radius: var(--radius-lg);
    background: linear-gradient(135deg, oklch(74% 0.14 252), oklch(62% 0.17 262));
    color: var(--tinta);
  }
  .convite::before {
    content: ""; position: absolute; inset: 0; z-index: -1; opacity: 0.35;
    background: repeating-linear-gradient(180deg, transparent 0 2.1rem, oklch(100% 0 0 / 0.35) 2.1rem calc(2.1rem + 1px));
    mask-image: linear-gradient(90deg, transparent 30%, #000);
  }
  .convite-texto { display: grid; gap: var(--space-4); justify-items: start; align-content: center; }
  .convite-titulo { max-inline-size: 16ch; font-size: clamp(2rem, 1.2rem + 2.8vw, 3.6rem); line-height: 0.98; letter-spacing: -0.045em; text-wrap: balance; }
  .convite-titulo em { font-weight: 400; letter-spacing: -0.02em; }
  .convite-lead { max-inline-size: 38ch; color: oklch(22% 0.04 262); font-size: var(--text-md); }
  .convite-acoes { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-block-start: var(--space-2); }
  .btn {
    display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 3rem; padding: 0 var(--space-6);
    border-radius: var(--radius-md); font-weight: 700; font-size: var(--text-sm); text-decoration: none;
    transition: translate var(--dur-base) var(--ease-soft), background-color var(--dur-fast) var(--ease-ui);
  }
  .btn--cheio { background: var(--tinta); color: oklch(96% 0.01 255); }
  .btn--linha { border: 1.5px solid var(--tinta); color: var(--tinta); }
  @media (hover: hover) {
    .btn:hover { translate: 0 -2px; }
    .btn--linha:hover { background: oklch(16% 0.03 262 / 0.08); }
  }

  .convite-codigo {
    display: grid; gap: var(--space-3); align-content: center; justify-self: stretch;
    padding: var(--space-6); border-radius: var(--radius-md);
    background: var(--tinta); color: oklch(95% 0.01 255);
    box-shadow: 0 30px 60px -25px oklch(16% 0.05 262 / 0.7);
  }
  .codigo-rotulo { color: oklch(72% 0.03 255); font: 600 var(--text-xs) / 1 var(--font-mono); letter-spacing: 0.12em; text-transform: uppercase; }
  .codigo-teclas { display: flex; gap: 0.3rem; min-inline-size: 0; }
  .tecla {
    display: grid; place-items: center; flex: 1; min-inline-size: 0; max-inline-size: 3.2rem; aspect-ratio: 4 / 5;
    border: 1px solid oklch(100% 0 0 / 0.14); border-radius: var(--radius-sm); background: oklch(100% 0 0 / 0.04);
    color: oklch(80% 0.13 252); font: 600 clamp(1.1rem, 0.8rem + 1vw, 1.6rem) / 1 var(--font-mono);
    animation: digita 6s var(--ease-soft) infinite; animation-delay: calc(var(--i) * 0.18s);
  }
  .tecla[data-hifen] { flex: 0.4; border-color: transparent; background: none; color: oklch(60% 0.03 255); }
  .codigo-entrar {
    display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); min-block-size: 2.75rem;
    border-radius: var(--radius-sm); background: oklch(74% 0.14 252); color: var(--tinta); font-weight: 700; font-size: var(--text-sm);
  }
  @keyframes digita {
    0%, 4% { opacity: 0; translate: 0 6px; }
    10%, 85% { opacity: 1; translate: 0 0; }
    95%, 100% { opacity: 0; translate: 0 0; }
  }
  @media (width >= 56rem) {
    .convite-codigo { rotate: -1.5deg; }
    .convite { grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); gap: var(--space-12); }
  }

  /* Links */
  .meio { display: grid; gap: var(--space-8); grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .marca-col { grid-column: 1 / -1; display: grid; gap: var(--space-3); align-content: start; max-inline-size: 30rem; }
  .brand { display: flex; align-items: baseline; gap: var(--space-2); font: 800 var(--text-lg) / 1 var(--font-display); letter-spacing: -0.03em; }
  .sinal { color: var(--color-accent); font-style: italic; font-weight: 400; }
  .origem { font-size: var(--text-sm); }
  .col { display: grid; gap: var(--space-4); align-content: start; }
  .col-titulo { font-weight: 700; font-size: var(--text-sm); }
  .col ul { display: grid; gap: var(--space-3); padding: 0; margin: 0; list-style: none; }
  .col-link { position: relative; color: var(--color-text-muted); text-decoration: none; transition: color var(--dur-fast) var(--ease-ui); }
  .col-link::after {
    content: ""; position: absolute; inset: auto 0 -3px; block-size: 1px; background: var(--color-accent);
    transform: scaleX(0); transform-origin: right; transition: transform var(--dur-base) var(--ease-soft);
  }
  @media (hover: hover) {
    .col-link:hover { color: var(--color-text); }
    .col-link:hover::after { transform: scaleX(1); transform-origin: left; }
  }
  .topo {
    grid-column: 1 / -1; justify-self: start; display: inline-flex; align-items: center; gap: var(--space-2);
    min-block-size: 2.75rem; padding: 0 var(--space-4); border: var(--line); border-radius: var(--radius-full);
    font-weight: 600; font-size: var(--text-sm); transition: border-color var(--dur-fast) var(--ease-ui);
  }
  .topo-ico { rotate: -90deg; }
  @media (hover: hover) { .topo:hover { border-color: var(--color-accent); } }
  @media (width >= 56rem) {
    .meio { grid-template-columns: minmax(0, 5fr) repeat(2, minmax(0, 2fr)) minmax(0, 3fr); align-items: start; }
    .marca-col, .topo { grid-column: auto; }
    .topo { justify-self: end; }
  }

  /* Quadro escuro com o nome em pontos */
  .quadro {
    position: relative; overflow: hidden; isolation: isolate;
    display: grid; gap: var(--space-2);
    padding: var(--space-6) clamp(var(--space-4), 3vw, var(--space-12)) var(--space-6);
    border-radius: var(--radius-lg);
    background:
      radial-gradient(120% 90% at 50% 0%, oklch(30% 0.03 258), transparent 70%),
      oklch(17% 0.012 258);
    box-shadow: inset 0 0 0 1px oklch(100% 0 0 / 0.06), 0 40px 80px -40px oklch(10% 0.03 260 / 0.6);
    color: oklch(85% 0.01 255);
  }
  .quadro::before {
    content: ""; position: absolute; inset: 0; z-index: -1; opacity: 0.5;
    background-image:
      linear-gradient(oklch(100% 0 0 / 0.035) 1px, transparent 1px),
      linear-gradient(90deg, oklch(100% 0 0 / 0.035) 1px, transparent 1px);
    background-size: 2.5rem 2.5rem;
    mask-image: radial-gradient(80% 80% at 50% 50%, #000, transparent);
  }
  .quadro::after {
    content: ""; position: absolute; inset: auto 8% 0; block-size: 6px; z-index: -1;
    border-radius: 3px 3px 0 0; background: oklch(28% 0.01 258);
  }
  .quadro-topo { display: flex; justify-content: space-between; }
  .giz { color: oklch(68% 0.02 255); font: 500 var(--text-xs) / 1 var(--font-mono); letter-spacing: 0.12em; text-transform: uppercase; }
  .quadro-nome { margin-block: calc(var(--space-2) * -1); }
  .quadro-dica { position: relative; justify-self: stretch; block-size: 1.2em; text-align: center; font: 500 var(--text-sm) / 1.2 var(--font-mono); }
  .quadro-dica > span { position: absolute; inset: 0; transition: opacity var(--dur-base) var(--ease-soft), translate var(--dur-base) var(--ease-soft); }
  .dica-parado { color: oklch(68% 0.02 255); }
  .dica-formado { color: oklch(80% 0.12 250); opacity: 0; translate: 0 6px; }
  .quadro[data-formado] .dica-parado { opacity: 0; translate: 0 -6px; }
  .quadro[data-formado] .dica-formado { opacity: 1; translate: 0 0; }
  .bottom {
    display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-2) var(--space-8);
    padding-block-start: var(--space-6); border-block-start: var(--line);
    color: var(--color-text-muted); font-size: var(--text-sm);
  }

  @media (prefers-reduced-motion: reduce) { .tecla { animation: none; } }
}
</style>
