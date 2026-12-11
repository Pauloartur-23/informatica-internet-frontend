<script setup lang="ts">
/** As telas de exemplo de cada passo do "Como funciona" (criar turma, entrar, mural, notas). Só visual. */
import AppIcon from '@/components/kit/AppIcon.vue'

defineProps<{ i: number }>()
const notas = [
  { nome: 'Beatriz Souza', cor: 320, estado: 'nota', valor: '9,5' },
  { nome: 'Caio Ramos', cor: 285, estado: 'nota', valor: '8,0' },
  { nome: 'Davi Lima', cor: 45, estado: 'revisar', valor: '' },
  { nome: 'Lucas Andrade', cor: 70, estado: 'nota', valor: '10' },
  { nome: 'Marina Prado', cor: 230, estado: 'falta', valor: '' },
]
const iniciais = (n: string) => n.split(' ').map((p) => p[0]).join('')
</script>

<template>
<!-- 1. Criar turma -->
<div v-if="i === 0" class="tela tela-criar">
  <div class="campos">
    <label class="campo"><span>Nome da turma</span><b>3º B · Desenvolvimento Web<i class="cursor" /></b></label>
    <label class="campo"><span>Matéria</span><b>Vue e Django</b></label>
    <div class="campo"><span>Cor</span>
      <span class="cores"><i v-for="h in [255, 285, 320, 20, 45, 230]" :key="h" :style="{ '--h': h }" :data-on="h === 255 || undefined" /></span>
    </div>
  </div>
  <div class="capa-previa">
    <span class="capa-sigla serif">3B</span>
    <div class="capa-info">
      <strong>3º B · Desenvolvimento Web</strong>
      <span class="chip-codigo">GR9-V9V <AppIcon name="copy" /></span>
    </div>
  </div>
</div>

<!-- 2. Entrar com o código -->
<div v-else-if="i === 1" class="tela tela-entrar">
  <p class="tela-titulo">Entrar numa turma</p>
  <p class="tela-sub">Digite o código que o professor passou.</p>
  <div class="teclas">
    <span v-for="(c, k) in ['G', 'R', '9', 'V', '9', '']" :key="k" class="tecla" :data-vazia="!c || undefined" :style="{ '--i': k }">{{ c }}<i v-if="!c" class="cursor" /></span>
  </div>
  <span class="botao">Entrar na turma</span>
  <div class="aviso"><AppIcon name="check" /> Você entrou em <b>3º B · Desenvolvimento Web</b></div>
</div>

<!-- 3. Mural -->
<div v-else-if="i === 2" class="tela tela-mural">
  <div class="mural-aviso">
    <span class="avatar" style="--h: 230">MC</span>
    <p><b>Marina Costa</b> · agora<br>A prova abre amanhã às 19h. Revisem props e emits!</p>
  </div>
  <p class="mural-rotulo">Vence primeiro</p>
  <ul class="mural-lista" role="list">
    <li><span class="ico ico--prova"><AppIcon name="checkSquare" /></span><span><b>Prova 1 · Componentes</b><small>40 min · 1 tentativa</small></span><em>amanhã</em></li>
    <li><span class="ico"><AppIcon name="edit" /></span><span><b>Lista 2 · Rotas</b><small>18 de 24 entregaram</small></span><em>em 3 dias</em></li>
    <li><span class="ico"><AppIcon name="book" /></span><span><b>Aula 3 · vue-router</b><small>Material</small></span><em class="neutro">novo</em></li>
  </ul>
</div>

<!-- 4. Notas -->
<div v-else class="tela tela-notas">
  <div class="notas-topo">
    <div><b>Prova 1 · Componentes</b><small>4 de 5 entregaram</small></div>
    <span class="botao botao--peq">Liberar notas</span>
  </div>
  <span class="barra"><span style="inline-size: 80%" /></span>
  <ul class="notas-lista" role="list">
    <li v-for="(a, k) in notas" :key="a.nome" :style="{ '--i': k }">
      <span class="avatar" :style="{ '--h': a.cor }">{{ iniciais(a.nome) }}</span>
      <span class="notas-nome">{{ a.nome }}</span>
      <span v-if="a.estado === 'nota'" class="nota">{{ a.valor }}<small>/10</small></span>
      <span v-else-if="a.estado === 'revisar'" class="tag">Revisar discursiva</span>
      <span v-else class="tag tag--falta">Não entregou</span>
    </li>
  </ul>
</div>
</template>

<style scoped>
@layer components {
  .tela { display: grid; gap: var(--space-4); align-content: start; }

  .cursor { display: inline-block; inline-size: 2px; block-size: 1.1em; margin-inline-start: 2px; vertical-align: -0.15em; background: var(--color-accent); animation: piscar 1s steps(1) infinite; }
  @keyframes piscar { 50% { opacity: 0; } }
  .avatar { display: grid; place-items: center; flex: none; inline-size: 2rem; block-size: 2rem; align-self: center; border-radius: 50%; background: oklch(45% 0.12 var(--h)); color: oklch(96% 0.02 var(--h)); font: 700 0.7rem / 1 var(--font-display); }
  .botao { display: grid; place-items: center; min-block-size: 2.75rem; padding: 0 var(--space-4); border-radius: var(--radius-md); background: linear-gradient(180deg, oklch(78% 0.15 248), oklch(64% 0.2 258)); box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.35), inset 0 -2px 0 oklch(30% 0.15 264 / 0.35), 0 8px 18px -10px oklch(60% 0.2 258 / 0.8); color: var(--color-on-accent); font-weight: 700; font-size: var(--text-sm); }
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
  @media (prefers-reduced-motion: reduce) { .cursor, .tecla, .aviso, .mural-lista li, .notas-lista li { animation: none; } }
}
</style>
