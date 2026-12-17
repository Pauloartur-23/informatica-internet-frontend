<script setup lang="ts">
/** Visão geral do professor: como as notas finais se distribuem e como foi cada atividade (entregas e média). */
import { computed } from 'vue'
import type { NotasTurma } from '@/api/sala'
import { fmtNota } from '@/composables/notas'

const props = defineProps<{ dados: NotasTurma }>()
const maxima = computed(() => Number(props.dados.nota_maxima) || 10)
const media = computed(() => Number(props.dados.media_aprovacao) || 0)

/* Distribuição das notas finais em 5 faixas */
const faixas = computed(() => {
  const n = 5
  const passo = maxima.value / n
  const contas = Array.from({ length: n }, (_v, i) => ({ de: i * passo, ate: (i + 1) * passo, total: 0 }))
  for (const a of props.dados.alunos) {
    if (a.final === null) continue
    const i = Math.min(n - 1, Math.floor(Number(a.final) / passo))
    contas[i]!.total++
  }
  const maior = Math.max(1, ...contas.map((c) => c.total))
  return contas.map((c) => ({ ...c, altura: (c.total / maior) * 100, abaixo: c.ate <= media.value }))
})
const semNota = computed(() => props.dados.alunos.filter((a) => a.final === null).length)

/* Cada atividade: quantos entregaram e a média (em % dos pontos) */
const atividades = computed(() => {
  const mapa = new Map<number, { titulo: string; pontos: number; entregues: number; notas: number[] }>()
  for (const a of props.dados.alunos) {
    for (const at of a.atividades) {
      const m = mapa.get(at.id) ?? { titulo: at.titulo, pontos: Number(at.pontos) || 1, entregues: 0, notas: [] }
      if (at.estado === 'corrigida' || at.estado === 'aguardando') m.entregues++
      if (at.nota !== null && at.estado !== 'perdida') m.notas.push(Number(at.nota))
      mapa.set(at.id, m)
    }
  }
  const total = props.dados.alunos.length || 1
  return [...mapa.entries()].map(([id, m]) => ({
    id,
    titulo: m.titulo,
    entregas: Math.round((m.entregues / total) * 100),
    media: m.notas.length ? Math.round((m.notas.reduce((s, x) => s + x, 0) / m.notas.length / m.pontos) * 100) : null,
  })).slice(-8)
})
</script>

<template>
  <div class="gt">
    <section class="gt-caixa" aria-labelledby="gt-dist">
      <header class="gt-cab">
        <h3 id="gt-dist" class="label muted">Notas finais da turma</h3>
        <span v-if="semNota" class="muted gt-obs">{{ semNota }} sem nota ainda</span>
      </header>
      <div class="gt-hist" role="img" :aria-label="faixas.map((f) => `${fmtNota(f.de)} a ${fmtNota(f.ate)}: ${f.total} alunos`).join('; ')">
        <div v-for="(f, i) in faixas" :key="i" class="gt-col">
          <span class="gt-n num">{{ f.total || '' }}</span>
          <span class="gt-barra" :data-abaixo="f.abaixo || undefined" :style="{ blockSize: `${Math.max(f.altura, f.total ? 6 : 2)}%` }" />
          <span class="gt-eixo num">{{ fmtNota(f.de) }}–{{ fmtNota(f.ate) }}</span>
        </div>
      </div>
      <p class="gt-legenda"><span class="gt-ponto" data-abaixo /> abaixo da média ({{ fmtNota(media) }}) <span class="gt-ponto" /> na média ou acima</p>
    </section>

    <section class="gt-caixa" aria-labelledby="gt-ativ">
      <header class="gt-cab"><h3 id="gt-ativ" class="label muted">Atividades recentes</h3><span class="muted gt-obs">entregas · média</span></header>
      <p v-if="!atividades.length" class="muted">Nenhuma atividade com nota ainda.</p>
      <ul v-else class="gt-lista" role="list">
        <li v-for="a in atividades" :key="a.id" class="gt-ativ">
          <span class="gt-titulo">{{ a.titulo }}</span>
          <span class="gt-trilho" :title="`${a.entregas}% entregaram`"><span class="gt-enche gt-enche--entregas" :style="{ inlineSize: `${a.entregas}%` }" /></span>
          <span class="num gt-val">{{ a.entregas }}%</span>
          <span class="gt-trilho" :title="a.media === null ? 'Sem notas' : `Média ${a.media}% dos pontos`"><span class="gt-enche" :style="{ inlineSize: `${a.media ?? 0}%` }" /></span>
          <span class="num gt-val">{{ a.media === null ? '—' : `${a.media}%` }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
@layer components {
  .gt { display: grid; gap: var(--space-4); grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); }
  .gt-caixa { display: grid; gap: var(--space-3); align-content: start; padding: var(--space-4) var(--space-5, 1.25rem); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .gt-cab { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-2); }
  .gt-obs { font-size: var(--text-xs); }
  .gt-hist { display: grid; grid-template-columns: repeat(5, 1fr); gap: var(--space-2); block-size: 9.5rem; align-items: end; }
  .gt-col { display: grid; grid-template-rows: auto 1fr auto; justify-items: center; gap: 4px; block-size: 100%; }
  .gt-col > .gt-barra { align-self: end; }
  .gt-n { font-size: var(--text-xs); font-weight: 700; }
  .gt-barra { inline-size: 100%; border-radius: 4px 4px 0 0; background: var(--color-accent); transition: block-size var(--dur-slow) var(--ease-soft); }
  .gt-barra[data-abaixo] { background: color-mix(in srgb, var(--color-warning) 80%, transparent); }
  .gt-eixo { font-size: 0.68rem; color: var(--color-text-muted); white-space: nowrap; }
  .gt-legenda { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; font-size: var(--text-xs); color: var(--color-text-muted); }
  .gt-ponto { inline-size: 0.6rem; aspect-ratio: 1; border-radius: 2px; background: var(--color-accent); }
  .gt-ponto[data-abaixo] { background: var(--color-warning); }
  .gt-lista { display: grid; gap: var(--space-2); list-style: none; padding: 0; }
  .gt-ativ { display: grid; grid-template-columns: minmax(0, 1fr) 3.5rem 2.6rem 3.5rem 2.6rem; align-items: center; gap: var(--space-2); font-size: var(--text-sm); }
  .gt-titulo { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .gt-trilho { block-size: 0.4rem; border-radius: 99px; background: var(--color-surface-2); overflow: hidden; }
  .gt-enche { display: block; block-size: 100%; background: var(--color-accent); }
  .gt-enche--entregas { background: var(--color-text-muted); }
  .gt-val { text-align: end; font-size: var(--text-xs); color: var(--color-text-muted); }
}
</style>
