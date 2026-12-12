<script setup lang="ts">
/**
 * "Do código da turma à nota": os passos à esquerda e, à direita, uma janela do app que troca de tela
 * conforme você rola (a janela fica presa enquanto os passos passam). No celular, cada passo mostra
 * a própria tela logo abaixo do texto.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import TelaPasso from './TelaPasso.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import AppIcon from '@/components/kit/AppIcon.vue'

defineProps<{ passos: { n: string; titulo: string; texto: string; detalhes?: string[] }[] }>()

const ativo = ref(0)
const itens = ref<HTMLElement[]>([])
const lista = ref<HTMLElement>()
let obs: IntersectionObserver | undefined

// Linha que liga os números: vai do 1º ao último círculo e se enche de azul conforme a página rola
const linha = ref({ topo: 0, alt: 0, cheio: 0 })
let quadro = 0
function medirLinha() {
  quadro = 0
  const ol = lista.value
  const nums = ol?.querySelectorAll<HTMLElement>('.passo-n')
  if (!ol || !nums?.length) return
  const base = ol.getBoundingClientRect().top
  const centro = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 - base }
  const topo = centro(nums[0]!)
  const alt = centro(nums[nums.length - 1]!) - topo
  const meio = innerHeight * 0.55 - base - topo
  linha.value = { topo, alt, cheio: Math.min(1, Math.max(0, meio / Math.max(1, alt))) }
}
const agendar = () => { if (!quadro) quadro = requestAnimationFrame(medirLinha) }

onMounted(() => {
  obs = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) if (e.isIntersecting) ativo.value = Number((e.target as HTMLElement).dataset.i)
    },
    { rootMargin: '-45% 0px -45% 0px' },
  )
  itens.value.forEach((el) => obs!.observe(el))
  medirLinha()
  addEventListener('scroll', agendar, { passive: true })
  addEventListener('resize', agendar)
})
onBeforeUnmount(() => {
  obs?.disconnect()
  cancelAnimationFrame(quadro)
  removeEventListener('scroll', agendar)
  removeEventListener('resize', agendar)
})

const enderecos = ['sala / nova turma', 'sala / entrar', 'sala / 3º B / mural', 'sala / 3º B / prova 1 / entregas']
</script>

<template>
  <section id="como-funciona" class="section como">
    <div class="container">
      <SectionHeading align="center" title="Do código da turma à" highlight="nota" highlight-style="accent" lead="Quatro passos, do primeiro dia de aula ao boletim." />

      <div class="como-grid">
        <ol ref="lista" class="passos" role="list" :style="{ '--linha-topo': `${linha.topo}px`, '--linha-alt': `${linha.alt}px`, '--linha-cheio': linha.cheio }">
          <li class="linha" aria-hidden="true"><span /></li>
          <li
            v-for="(p, i) in passos" :key="p.n" ref="itens" :data-i="i" class="passo"
            :data-ativo="ativo === i || undefined" :aria-current="ativo === i ? 'step' : undefined"
          >
            <span class="passo-n" aria-hidden="true" :data-passou="i < ativo || undefined">{{ p.n }}</span>
            <div class="passo-texto">
              <h3 class="passo-titulo">{{ p.titulo }}</h3>
              <p class="passo-desc">{{ p.texto }}</p>
              <ul v-if="p.detalhes" class="passo-detalhes" role="list">
                <li v-for="d in p.detalhes" :key="d"><AppIcon name="check" />{{ d }}</li>
              </ul>
            </div>
            <div class="janela janela--celular" aria-hidden="true">
              <div class="janela-corpo"><TelaPasso :i="i" /></div>
            </div>
          </li>
        </ol>

        <div class="palco" aria-hidden="true">
          <div class="janela">
            <div class="janela-barra"><i /><i /><i /><span class="janela-end">{{ enderecos[ativo] }}</span></div>
            <div class="janela-corpo">
              <Transition name="tela" mode="out-in">
                <TelaPasso :key="ativo" :i="ativo" />
              </Transition>
            </div>
          </div>
          <div class="pontos" aria-hidden="true"><i v-for="(p, i) in passos" :key="p.n" :data-on="ativo === i || undefined" /></div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
@layer components {
  .como-grid { display: grid; gap: var(--space-12); margin-block-start: var(--space-12); }

  /* Passos */
  .passos { position: relative; display: grid; }
  .passo { position: relative; display: grid; grid-template-columns: auto 1fr; gap: var(--space-4) var(--space-5, 1.25rem); padding-block: var(--space-6); }
  .passo-n {
    position: relative; z-index: 1; display: grid; place-items: center; inline-size: 2.5rem; aspect-ratio: 1; border-radius: 50%;
    border: 1.5px solid color-mix(in srgb, var(--color-accent) 55%, var(--color-line)); background: var(--color-bg); color: var(--color-accent-text);
    font: 700 var(--text-sm) / 1 var(--font-display); transition: all var(--dur-base) var(--ease-soft);
  }
  /* Linha contínua do 1º ao último número; o azul enche conforme a rolagem */
  .linha { position: absolute; inset-inline-start: calc(1.25rem - 1px); inset-block-start: var(--linha-topo); block-size: var(--linha-alt); inline-size: 2px; border-radius: 1px; background: var(--color-line); pointer-events: none; }
  .linha span { display: block; inline-size: 100%; block-size: 100%; border-radius: inherit; background: linear-gradient(180deg, var(--signal-400, var(--color-accent)), var(--color-accent)); box-shadow: 0 0 12px color-mix(in srgb, var(--color-accent) 60%, transparent); transform-origin: top; scale: 1 var(--linha-cheio); }
  .passo-n { z-index: 1; }
  .passo-texto { display: grid; gap: var(--space-2); align-content: start; padding-block-start: 0.35rem; }
  .passo-titulo { font-size: var(--text-xl); letter-spacing: -0.035em; line-height: 1.05; transition: color var(--dur-base) var(--ease-ui); }
  .passo-desc { max-inline-size: 40ch; color: var(--color-text-muted); }
  .passo-detalhes { display: grid; gap: var(--space-2); margin: var(--space-2) 0 0; padding: 0; list-style: none; font-size: var(--text-sm); }
  .passo-detalhes li { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text); }
  .passo-detalhes :deep(svg) { flex: none; inline-size: 1rem; color: var(--color-accent-text); }
  .janela--celular { grid-column: 1 / -1; }

  /* Janela do app */
  .janela { overflow: hidden; border: var(--line); border-radius: var(--radius-lg); background: var(--color-surface); }
  .janela-barra { display: flex; align-items: center; gap: 6px; padding: 0.7rem var(--space-4); border-block-end: var(--line); }
  .janela-barra i { inline-size: 9px; aspect-ratio: 1; border-radius: 50%; background: var(--color-surface-2); }
  .janela-end { margin-inline-start: var(--space-3); padding: 0.2rem var(--space-3); border-radius: var(--radius-full); background: var(--color-bg); color: var(--color-text-muted); font: 500 var(--text-xs) / 1.4 var(--font-mono); }
  .janela-corpo { display: grid; min-block-size: 23rem; padding: var(--space-6); background: var(--color-bg); }
  .palco { display: none; }

  .tela { display: grid; gap: var(--space-4); align-content: start; }
  .tela-enter-active { transition: opacity 0.35s var(--ease-ui), translate 0.5s var(--ease-soft); }
  .tela-leave-active { transition: opacity 0.18s var(--ease-ui); }
  .tela-enter-from { opacity: 0; translate: 0 12px; }
  .tela-leave-to { opacity: 0; }

  .cursor { display: inline-block; inline-size: 2px; block-size: 1.1em; margin-inline-start: 2px; vertical-align: -0.15em; background: var(--color-accent); animation: piscar 1s steps(1) infinite; }
  @keyframes piscar { 50% { opacity: 0; } }
  .avatar { display: grid; place-items: center; flex: none; inline-size: 2rem; aspect-ratio: 1; border-radius: 50%; background: oklch(45% 0.12 var(--h)); color: oklch(96% 0.02 var(--h)); font: 700 0.7rem / 1 var(--font-display); }
  .botao { display: grid; place-items: center; min-block-size: 2.75rem; padding: 0 var(--space-4); border-radius: var(--radius-sm); background: var(--color-accent); color: var(--color-on-accent); font-weight: 700; font-size: var(--text-sm); }
  .botao--peq { min-block-size: 2.25rem; }

  /* 1 */
  .tela-criar { grid-template-columns: 1fr; gap: var(--space-6); }
  .campos { display: grid; gap: var(--space-3); }
  .campo { display: grid; gap: 0.35rem; }
  .campo > span { color: var(--color-text-muted); font-size: var(--text-xs); font-weight: 600; }
  .campo b { padding: 0.6rem var(--space-3); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); font-weight: 500; font-size: var(--text-sm); }
  .campo:first-child b { border-color: var(--color-accent); }
  .cores { display: flex; gap: var(--space-2); }
  .cores i { inline-size: 1.5rem; aspect-ratio: 1; border-radius: 50%; background: oklch(55% 0.14 var(--h)); }
  .cores i[data-on] { box-shadow: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-accent); }
  .capa-previa { position: relative; display: grid; align-content: end; min-block-size: 9rem; overflow: hidden; padding: var(--space-4); border-radius: var(--radius-md); color: oklch(96% 0.02 255);
    background: repeating-linear-gradient(180deg, transparent 0 1.2rem, oklch(100% 0 0 / 0.1) 1.2rem calc(1.2rem + 1px)), linear-gradient(150deg, oklch(52% 0.16 255), oklch(24% 0.08 265)); }
  .capa-sigla { position: absolute; inset: auto 1rem -0.6rem auto; font-size: 6rem; line-height: 1; opacity: 0.55; font-style: italic; }
  .capa-info { position: relative; display: grid; gap: var(--space-2); justify-items: start; }
  .chip-codigo { display: inline-flex; align-items: center; gap: var(--space-2); padding: 0.3rem var(--space-3); border-radius: var(--radius-sm); background: oklch(15% 0.04 262 / 0.6); font: 600 var(--text-sm) / 1 var(--font-mono); letter-spacing: 0.12em; }

  /* 2 */
  .tela-entrar { justify-items: center; text-align: center; align-content: center; }
  .tela-titulo { font: 700 var(--text-lg) / 1.1 var(--font-display); letter-spacing: -0.03em; }
  .tela-sub { color: var(--color-text-muted); font-size: var(--text-sm); margin-block-start: calc(var(--space-3) * -1); }
  .teclas { display: flex; gap: 0.45rem; }
  .tecla { display: grid; place-items: center; inline-size: clamp(2.4rem, 7vw, 3.1rem); aspect-ratio: 4 / 5; border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); font: 600 var(--text-lg) / 1 var(--font-mono); animation: entra 0.4s var(--ease-soft) both; animation-delay: calc(var(--i) * 0.12s); }
  .tecla:nth-child(3) { margin-inline-end: 0.6rem; }
  .tecla[data-vazia] { border-color: var(--color-accent); }
  .tela-entrar .botao { inline-size: min(100%, 20rem); }
  .aviso { display: inline-flex; align-items: center; gap: var(--space-2); padding: 0.55rem var(--space-4); border-radius: var(--radius-full); background: var(--color-surface); color: var(--color-text-muted); font-size: var(--text-sm); animation: entra 0.5s var(--ease-soft) 0.9s both; }
  .aviso :deep(svg) { color: var(--color-accent); }
  @keyframes entra { from { opacity: 0; translate: 0 8px; } }

  /* 3 */
  .mural-aviso { display: flex; gap: var(--space-3); padding: var(--space-4); border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); font-size: var(--text-sm); }
  .mural-rotulo { color: var(--color-text-muted); font-size: var(--text-xs); font-weight: 600; }
  .mural-lista { display: grid; gap: var(--space-2); margin-block-start: calc(var(--space-2) * -1); }
  .mural-lista li { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: var(--space-3); padding: var(--space-3); border: var(--line); border-radius: var(--radius-md); animation: entra 0.45s var(--ease-soft) both; }
  .mural-lista li:nth-child(2) { animation-delay: 0.08s; } .mural-lista li:nth-child(3) { animation-delay: 0.16s; }
  .mural-lista span:nth-child(2) { display: grid; font-size: var(--text-sm); }
  .mural-lista small, .notas-topo small { color: var(--color-text-muted); }
  .mural-lista em { padding: 0.2rem 0.6rem; border-radius: var(--radius-full); background: color-mix(in oklch, var(--color-accent) 18%, transparent); color: var(--color-accent-text); font: 600 var(--text-xs) / 1.4 var(--font-text); font-style: normal; }
  .mural-lista em.neutro { background: var(--color-surface-2); color: var(--color-text-muted); }
  .ico { display: grid; place-items: center; inline-size: 2.1rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-text-muted); }
  .ico--prova { background: color-mix(in oklch, var(--color-accent) 20%, transparent); color: var(--color-accent-text); }

  /* 4 */
  .notas-topo { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
  .notas-topo div { display: grid; font-size: var(--text-sm); }
  .barra { display: block; block-size: 4px; border-radius: 2px; background: var(--color-surface-2); overflow: hidden; margin-block-start: calc(var(--space-2) * -1); }
  .barra span { display: block; block-size: 100%; background: var(--color-accent); }
  .notas-lista { display: grid; }
  .notas-lista li { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: var(--space-3); padding-block: 0.6rem; border-block-end: var(--line); animation: entra 0.4s var(--ease-soft) both; animation-delay: calc(var(--i) * 0.07s); font-size: var(--text-sm); }
  .nota { font: 700 var(--text-md) / 1 var(--font-display); }
  .nota small { color: var(--color-text-muted); font-weight: 500; font-size: 0.75em; }
  .tag { padding: 0.2rem 0.6rem; border-radius: var(--radius-full); background: color-mix(in oklch, var(--color-accent) 18%, transparent); color: var(--color-accent-text); font-size: var(--text-xs); font-weight: 600; }
  .tag--falta { background: var(--color-surface-2); color: var(--color-text-muted); }

  /* Celular: cada passo mostra a sua tela */
  @media (width < 64rem) {
    .janela--celular .janela-corpo { min-block-size: 0; }
  }

  /* Computador: passos com rolagem + janela presa */
  @media (width >= 64rem) {
    .como-grid { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-16); }
    .passo { min-block-size: 50vh; align-content: center; padding-block: 0; }
    .passo:last-of-type { min-block-size: 40vh; }
    .passo-titulo, .passo-desc, .passo-detalhes { opacity: 0.4; transition: opacity var(--dur-base) var(--ease-ui); }
    .passo[data-ativo] .passo-titulo, .passo[data-ativo] .passo-desc, .passo[data-ativo] .passo-detalhes { opacity: 1; }
    .passo-detalhes li { translate: -6px 0; transition: translate var(--dur-slow) var(--ease-soft); }
    .passo[data-ativo] .passo-detalhes li { translate: 0 0; }
    .passo-n[data-passou] { border-color: var(--color-accent); color: var(--color-accent-text); }
    .passo[data-ativo] .passo-n { border-color: var(--color-accent); background: var(--color-accent); color: var(--color-on-accent); scale: 1.08; }
    .passo-titulo { font-size: clamp(1.6rem, 1rem + 1.5vw, 2.4rem); }
    .janela--celular { display: none; }
    .palco { position: sticky; inset-block-start: calc(50vh - 15rem); display: grid; gap: var(--space-4); align-self: start; margin-block: 8vh; }
    .palco .janela { box-shadow: 0 40px 80px -40px oklch(0% 0 0 / 0.65); }
    .pontos { display: flex; justify-content: center; gap: var(--space-2); }
    .pontos i { inline-size: 6px; block-size: 6px; border-radius: 3px; background: var(--color-surface-2); transition: inline-size var(--dur-base) var(--ease-soft), background-color var(--dur-fast) var(--ease-ui); }
    .pontos i[data-on] { inline-size: 1.5rem; background: var(--color-accent); }
  }
}
</style>
