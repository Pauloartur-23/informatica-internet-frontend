<script setup lang="ts">
/** As notas de uma pessoa numa turma: nota final, situação, cada período e as atividades que contaram. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import UiBadge from '@/components/kit/UiBadge.vue'
import type { ConfigNotas, LinhaNotas } from '@/api/sala'
import { ESTADO, SITUACAO, fmtNota, pesoPct, proporcao } from '@/composables/notas'
import { tipoLabel } from '@/composables/turma'
import { dayMonth } from '@/composables/format'

const props = withDefaults(defineProps<{ config: ConfigNotas; linha: LinhaNotas; abrirAtividades?: boolean }>(), { abrirAtividades: false })

const periodos = computed(() =>
  props.config.periodos.length
    ? props.config.periodos.map((p) => ({ chave: String(p.id), nome: p.nome, peso: pesoPct(props.config, p.peso), id: p.id ?? null }))
    : [],
)
const nomePeriodo = (id: number | null) => props.config.periodos.find((p) => p.id === id)?.nome ?? '—'
const sit = computed(() => SITUACAO[props.linha.situacao])
const falta = computed(() => {
  if (props.linha.final === null) return null
  const d = Number(props.config.media_aprovacao) - Number(props.linha.final)
  return d > 0 ? d : null
})
const contadas = computed(() => props.linha.atividades.filter((a) => a.nota !== null).length)
</script>

<template>
  <div class="cn">
    <div class="cn-final" :data-situacao="linha.situacao">
      <p class="label muted">Nota final</p>
      <p class="cn-nota"><span class="num">{{ fmtNota(linha.final) }}</span><small class="num"> / {{ fmtNota(config.nota_maxima) }}</small></p>
      <div class="cn-barra" aria-hidden="true">
        <span class="cn-preenche" :style="{ inlineSize: `${proporcao(linha.final, config.nota_maxima)}%` }" />
        <span class="cn-media" :style="{ insetInlineStart: `${proporcao(config.media_aprovacao, config.nota_maxima)}%` }" />
      </div>
      <div class="cn-sit">
        <UiBadge :label="sit.label" :tone="sit.tone" dot />
        <span class="muted">Média para aprovar: <strong class="num">{{ fmtNota(config.media_aprovacao) }}</strong></span>
      </div>
      <p v-if="falta" class="cn-falta">Faltam <strong class="num">{{ fmtNota(falta) }}</strong> pontos na média para aprovar.</p>
    </div>

    <ul v-if="periodos.length" class="cn-periodos">
      <li v-for="p in periodos" :key="p.chave" class="cn-periodo">
        <span class="cn-p-nome">{{ p.nome }}</span>
        <span v-if="p.peso !== null" class="cn-p-peso label muted">{{ p.peso }}%</span>
        <span class="cn-p-nota num">{{ fmtNota(linha.notas_periodos[p.chave]) }}</span>
        <span class="cn-barra cn-barra--fina" aria-hidden="true"><span class="cn-preenche" :style="{ inlineSize: `${proporcao(linha.notas_periodos[p.chave] ?? null, config.nota_maxima)}%` }" /></span>
      </li>
    </ul>

    <details v-if="linha.atividades.length" class="cn-ativs" :open="abrirAtividades">
      <summary><span>Atividades que valem nota</span><span class="muted num">{{ contadas }} de {{ linha.atividades.length }} com nota</span></summary>
      <ul class="cn-lista">
        <li v-for="a in linha.atividades" :key="a.id" class="cn-ativ" :data-estado="a.estado">
          <RouterLink :to="`/turmas/${config.turma}/atividades/${a.id}`" class="cn-a-titulo">{{ a.titulo }}</RouterLink>
          <span class="cn-a-meta muted">{{ tipoLabel[a.tipo] }}<template v-if="periodos.length"> · {{ nomePeriodo(a.periodo) }}</template><template v-if="a.prazo"> · {{ dayMonth(a.prazo) }}</template></span>
          <span class="cn-a-estado">{{ ESTADO[a.estado] }}</span>
          <span class="cn-a-nota num"><strong>{{ fmtNota(a.nota) }}</strong> / {{ fmtNota(a.pontos) }}</span>
        </li>
      </ul>
    </details>
    <p v-else class="muted cn-sem">Nenhuma atividade com nota ainda.</p>
  </div>
</template>

<style scoped>
@layer components {
  .cn { display: grid; gap: var(--space-4); }
  .cn-final { display: grid; gap: var(--space-2); }
  .cn-nota { font-size: clamp(2.4rem, 1.8rem + 2vw, 3.4rem); font-weight: 700; letter-spacing: -0.04em; line-height: 1; }
  .cn-nota small { font-size: 0.4em; color: var(--color-text-muted); font-weight: 600; letter-spacing: 0; }
  .cn-barra { position: relative; display: block; block-size: 0.5rem; border-radius: 99px; background: var(--color-surface-2); overflow: visible; }
  .cn-barra--fina { block-size: 0.3rem; grid-column: 1 / -1; overflow: hidden; }
  .cn-preenche { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: var(--color-accent); transition: inline-size var(--dur-slow) var(--ease-soft); }
  [data-situacao="aprovado"] .cn-preenche { background: var(--color-success); }
  [data-situacao="reprovado"] .cn-preenche { background: var(--color-danger); }
  [data-situacao="abaixo_da_media"] .cn-preenche { background: var(--color-warning); }
  .cn-media { position: absolute; inset-block: -4px; inline-size: 2px; background: var(--color-text); border-radius: 1px; }
  .cn-sit { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; font-size: var(--text-sm); }
  .cn-falta { font-size: var(--text-sm); color: var(--color-text-muted); }
  .cn-periodos { display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr)); list-style: none; padding: 0; }
  .cn-periodo { display: grid; grid-template-columns: 1fr auto; align-items: baseline; gap: var(--space-1) var(--space-2); padding: var(--space-3); background: var(--color-surface); border-radius: var(--radius-sm); }
  .cn-p-nome { font-weight: 600; font-size: var(--text-sm); }
  .cn-p-peso { grid-column: 2; grid-row: 1; }
  .cn-p-nota { grid-column: 1 / -1; font-size: var(--text-xl); font-weight: 700; }
  .cn-ativs { border-block-start: var(--line); padding-block-start: var(--space-3); }
  .cn-ativs summary { display: flex; justify-content: space-between; gap: var(--space-3); cursor: pointer; font-weight: 600; font-size: var(--text-sm); }
  .cn-lista { display: grid; list-style: none; padding: 0; margin-block-start: var(--space-2); }
  .cn-ativ { display: grid; grid-template-columns: 1fr auto; gap: 2px var(--space-3); padding: var(--space-2) 0; border-block-end: var(--line); font-size: var(--text-sm); }
  .cn-ativ:last-child { border-block-end: 0; }
  .cn-a-titulo { color: var(--color-text); font-weight: 600; text-decoration: none; overflow-wrap: anywhere; }
  @media (hover: hover) { .cn-a-titulo:hover { color: var(--color-accent-text); } }
  .cn-a-meta { grid-column: 1; font-size: var(--text-xs); }
  .cn-a-estado { grid-column: 2; grid-row: 2; justify-self: end; font-size: var(--text-xs); color: var(--color-text-muted); }
  .cn-ativ[data-estado="perdida"] .cn-a-estado { color: var(--color-danger); }
  .cn-ativ[data-estado="aguardando"] .cn-a-estado { color: var(--color-warning); }
  .cn-a-nota { grid-column: 2; grid-row: 1; justify-self: end; color: var(--color-text-muted); }
  .cn-a-nota strong { color: var(--color-text); }
  .cn-sem { font-size: var(--text-sm); }
}
</style>
