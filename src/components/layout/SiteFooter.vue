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
import { onMounted, onUnmounted, ref } from 'vue'
import { abreNoScroll, gsap, prefersReducedMotion, scrollToTop } from '@/motion/useMotion'
import { useCookies } from '@/composables/useCookies'

const auth = useAuthStore()
const year = new Date().getFullYear()
const { reabrir } = useCookies()

// A faixa azul do convite chega arredondada e se abre até a largura toda com o scroll
const convite = ref<HTMLElement>()
let ctx: gsap.Context | null = null
onMounted(() => {
  if (!convite.value || prefersReducedMotion() || site.motion.engine !== 'gsap') return
  ctx = gsap.context(() => abreNoScroll(convite.value!))
})
onUnmounted(() => ctx?.revert())
const codigo = ['G', 'R', '9', '-', 'V', '9', 'V']
</script>

<template>
  <footer class="footer">
    <section ref="convite" class="convite" aria-labelledby="convite-titulo">
      <div class="container convite-inner">
        <div class="convite-texto">
          <h2 id="convite-titulo" class="convite-titulo">A próxima aula começa com um código.</h2>
          <p class="convite-lead">Crie a turma agora e passe o código no quadro. Em um minuto os alunos já estão dentro.</p>
          <div class="convite-acoes">
            <RouterLink v-if="auth.isLoggedIn" to="/turmas" class="btn btn--cheio volume">Ir para minhas turmas <AppIcon name="arrowRight" data-seta /></RouterLink>
            <template v-else>
              <RouterLink to="/cadastro" class="btn btn--cheio volume">Criar minha turma <AppIcon name="arrowRight" data-seta /></RouterLink>
              <RouterLink to="/turmas?entrar=1" class="btn btn--linha volume">Tenho um código</RouterLink>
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
      </div>
    </section>

    <div class="container meio">
      <div class="marca-col">
        <p class="brand"><span class="sinal serif" aria-hidden="true">§</span>{{ site.name }}</p>
        <p class="muted">{{ site.tagline }}.</p>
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

    <div class="quadro">
      <DotWordmark :text="site.name" />
      <div class="container bottom">
        <span>© {{ year }} {{ site.name }}</span>
        <nav class="legal" aria-label="Termos e privacidade">
          <RouterLink to="/termos">Termos de uso</RouterLink>
          <RouterLink to="/privacidade">Privacidade</RouterLink>
          <button type="button" @click="reabrir">Cookies</button>
        </nav>
      </div>
    </div>
  </footer>
</template>

<style scoped>
@layer components {
  .footer { display: grid; background: var(--color-bg); }

  /* Convite azul */
  .convite {
    --tinta: oklch(16% 0.03 262);
    position: relative; overflow: hidden; isolation: isolate;
    padding-block: clamp(2.75rem, 1.5rem + 3.5vw, 5rem);
    background: linear-gradient(135deg, oklch(72% 0.18 250), oklch(56% 0.23 264));
    color: var(--tinta);
  }
  .convite::before {
    content: ""; position: absolute; inset: 0; z-index: -1; opacity: 0.35;
    background: repeating-linear-gradient(180deg, transparent 0 2.1rem, oklch(100% 0 0 / 0.35) 2.1rem calc(2.1rem + 1px));
    mask-image: linear-gradient(90deg, transparent 30%, #000);
  }
  .convite-inner { display: grid; gap: var(--space-12); align-items: center; }
  .convite-texto { display: grid; gap: var(--space-4); justify-items: start; align-content: center; }
  .convite-titulo { max-inline-size: 16ch; font-size: clamp(2.2rem, 1.2rem + 3.4vw, 4.6rem); line-height: 0.98; letter-spacing: -0.045em; text-wrap: balance; }
  .convite-titulo em { font-weight: 400; letter-spacing: -0.02em; }
  .convite-lead { max-inline-size: 40ch; color: oklch(22% 0.04 262); font-size: var(--text-lg); }
  .convite-acoes { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-block-start: var(--space-2); }
  .btn {
    display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 3rem; padding: 0 var(--space-6);
    border-radius: var(--radius-md); font-weight: 700; font-size: var(--text-sm); text-decoration: none;
  }
  /* No azul: botão cheio em tinta escura e botão de linha translúcido, com o volume dos outros botões */
  .btn--cheio {
    --vol-fundo: linear-gradient(180deg, oklch(30% 0.05 262), var(--tinta));
    --vol-sombra: inset 0 1px 0 oklch(100% 0 0 / 0.14), 0 10px 22px -10px oklch(15% 0.1 264 / 0.8);
    --vol-sombra-hover: inset 0 1px 0 oklch(100% 0 0 / 0.18), 0 18px 30px -12px oklch(15% 0.1 264 / 0.9);
    --vol-brilho: oklch(100% 0 0 / 0.18);
    border: 1px solid transparent; color: oklch(96% 0.01 255);
  }
  /* Simples: transparente com borda escura; no hover se enche com a tinta */
  .btn--linha {
    --vol-fundo: transparent;
    --vol-sombra: none;
    --vol-sombra-hover: inset 0 1px 0 oklch(100% 0 0 / 0.18), 0 18px 30px -12px oklch(15% 0.1 264 / 0.9);
    --vol-brilho: oklch(100% 0 0 / 0.18);
    border: 1.5px solid var(--tinta); color: var(--tinta);
    transition: translate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1), box-shadow 0.35s var(--ease-soft), background-color 0.3s var(--ease-soft), color 0.3s var(--ease-soft);
  }
  @media (hover: hover) { .btn--linha.volume:hover { border-color: var(--tinta); background: var(--tinta); color: oklch(96% 0.01 255); } }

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
    border-radius: var(--radius-md); background: linear-gradient(180deg, oklch(78% 0.15 248), oklch(64% 0.2 258)); box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.35), inset 0 -2px 0 oklch(30% 0.15 264 / 0.35), 0 8px 18px -10px oklch(60% 0.2 258 / 0.8); color: var(--tinta); font-weight: 700; font-size: var(--text-sm);
  }
  @keyframes digita {
    0%, 4% { opacity: 0; translate: 0 6px; }
    10%, 85% { opacity: 1; translate: 0 0; }
    95%, 100% { opacity: 0; translate: 0 0; }
  }
  @media (width >= 56rem) {
    .convite-codigo { rotate: -1.5deg; }
    .convite-inner { grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); gap: var(--space-16); }
  }

  /* Links */
  .meio { display: grid; gap: var(--space-8); padding-block: var(--space-12) var(--space-6); grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .marca-col { grid-column: 1 / -1; display: grid; gap: var(--space-3); align-content: start; max-inline-size: 30rem; }
  .brand { display: flex; align-items: baseline; gap: var(--space-2); font: 800 var(--text-lg) / 1 var(--font-display); letter-spacing: -0.03em; }
  .sinal { color: var(--color-accent); font-style: italic; font-weight: 400; }
  .origem { font-size: var(--text-sm); }
  .col { display: grid; gap: var(--space-4); align-content: start; }
  .col-titulo { font-weight: 700; font-size: var(--text-sm); color: var(--color-accent-text); }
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

  /* Quadro com o nome em pontos: largura inteira, só cinza escuro e os pontos */
  .quadro { display: grid; gap: var(--space-4); padding-block: 0 var(--space-6); }

  .bottom {
    display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-2) var(--space-8);
    padding-block-start: var(--space-6);
    color: var(--color-text-muted); font-size: var(--text-sm);
  }

  .legal { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-6); }
  .legal a, .legal button { padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: none; cursor: pointer; }
  @media (hover: hover) { .legal a:hover, .legal button:hover { color: var(--color-accent-text); } }

  @media (prefers-reduced-motion: reduce) { .tecla { animation: none; } }
}
</style>
