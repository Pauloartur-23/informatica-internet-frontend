<script setup lang="ts">
/** Boletim: as notas de todas as turmas em que você estuda, com a situação de cada uma. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import UiBadge from '@/components/kit/UiBadge.vue'
import UiButton from '@/components/kit/UiButton.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import CartaoNotas from '@/components/notas/CartaoNotas.vue'
import TurmaCover from '@/components/turmas/TurmaCover.vue'
import { notasApi, type BoletimTurma } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { SITUACAO, fmtNota, proporcao } from '@/composables/notas'
import { useTurmasStore } from '@/stores/turmas'
import { turmaHue } from '@/composables/turma'
import { downloadCsv } from '@/composables/download'
import './painel.css'

const turmas = useTurmasStore()
const lista = ref<BoletimTurma[] | null>(null)
const erro = ref('')
const verArquivadas = ref(false)
const aberta = ref<number | null>(null)

async function carregar() {
  erro.value = ''
  try {
    const [b] = await Promise.all([notasApi.boletim(), turmas.carregar()])
    lista.value = b
  } catch (e) {
    erro.value = errorMessage(e)
  }
}
onMounted(carregar)

const visiveis = computed(() => (lista.value ?? []).filter((t) => verArquivadas.value || !t.arquivada))
const arquivadas = computed(() => (lista.value ?? []).filter((t) => t.arquivada).length)
const turmaDe = (id: number) => turmas.lista.find((t) => t.id === id)
const resumo = computed(() => {
  const ativas = (lista.value ?? []).filter((t) => !t.arquivada)
  const com = ativas.filter((t) => t.final !== null)
  // média geral na escala 0–10, para turmas com notas máximas diferentes
  const media = com.length ? com.reduce((s, t) => s + (Number(t.final) / Number(t.nota_maxima)) * 10, 0) / com.length : null
  return {
    media,
    aprovado: ativas.filter((t) => t.situacao === 'aprovado').length,
    atencao: ativas.filter((t) => t.situacao === 'abaixo_da_media' || t.situacao === 'reprovado').length,
    total: ativas.length,
  }
})
const maxPeriodos = computed(() => Math.max(1, ...visiveis.value.map((t) => t.periodos.length)))
function baixar() {
  downloadCsv('boletim.csv', visiveis.value.map((t) => {
    const l: Record<string, string> = { Turma: t.turma_nome, Professor: t.professor }
    for (let i = 0; i < maxPeriodos.value; i++) {
      const p = t.periodos[i]
      l[`Período ${i + 1}`] = p ? `${p.nome}: ${fmtNota(t.notas_periodos[String(p.id)] ?? null)}` : ''
    }
    l.Final = fmtNota(t.final)
    l['Nota máxima'] = fmtNota(t.nota_maxima)
    l['Situação'] = SITUACAO[t.situacao].label
    return l
  }))
}
</script>

<template>
  <div class="painel">
    <PaginaTopo title="Boletim" text="Suas notas de todas as turmas, período a período.">
      <UiButton v-if="visiveis.length" label="Baixar planilha" icon="download" variant="ghost" @click="baixar" />
    </PaginaTopo>
    <ApiStatus :error="erro" @retry="carregar" />

    <SkeletonBlock v-if="!lista && !erro" height="22rem" />
    <EmptyState v-else-if="lista && !lista.length" icon="award" title="Nada no boletim ainda" text="O boletim mostra as turmas em que você estuda. Entre numa turma com o código que o professor passou.">
      <UiButton label="Ir para minhas turmas" to="/turmas" variant="primary" />
    </EmptyState>

    <template v-else-if="lista">
      <dl class="bo-resumo painel-caixa">
        <div><dt class="label muted">Média geral</dt><dd class="num">{{ fmtNota(resumo.media) }}<small> / 10</small></dd></div>
        <div><dt class="label muted">Aprovado em</dt><dd class="num">{{ resumo.aprovado }}<small> de {{ resumo.total }} turmas</small></dd></div>
        <div><dt class="label muted">Precisam de atenção</dt><dd class="num" :data-alerta="resumo.atencao || undefined">{{ resumo.atencao }}</dd></div>
      </dl>

      <div class="bo-tabela-caixa painel-caixa">
        <table class="bo-tabela">
          <thead>
            <tr>
              <th scope="col">Turma</th>
              <th v-for="i in maxPeriodos" :key="i" scope="col" class="bo-n">{{ i }}º</th>
              <th scope="col" class="bo-n">Final</th>
              <th scope="col">Situação</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="t in visiveis" :key="t.turma">
              <tr class="bo-linha" :data-aberta="aberta === t.turma || undefined" @click="aberta = aberta === t.turma ? null : t.turma">
                <th scope="row">
                  <span class="bo-turma">
                    <span class="bo-capa" :style="{ '--h': turmaDe(t.turma) ? turmaHue(turmaDe(t.turma)!) : 255 }">
                      <TurmaCover v-if="turmaDe(t.turma)" :turma="turmaDe(t.turma)!" size="banner" />
                    </span>
                    <span class="bo-turma-texto">
                      <button type="button" class="bo-nome" :aria-expanded="aberta === t.turma">{{ t.turma_nome }}</button>
                      <span class="muted">{{ t.professor ? `Prof. ${t.professor}` : '' }}<template v-if="t.arquivada"> · arquivada</template></span>
                    </span>
                  </span>
                </th>
                <td v-for="i in maxPeriodos" :key="i" class="bo-n num">
                  <template v-if="t.periodos[i - 1]">
                    <span :title="t.periodos[i - 1]!.nome">{{ fmtNota(t.notas_periodos[String(t.periodos[i - 1]!.id)]) }}</span>
                  </template>
                  <template v-else-if="i === 1 && !t.periodos.length">{{ fmtNota(t.notas_periodos.geral) }}</template>
                  <span v-else class="muted">·</span>
                </td>
                <td class="bo-n">
                  <span class="bo-final num">{{ fmtNota(t.final) }}<small> / {{ fmtNota(t.nota_maxima) }}</small></span>
                  <span class="bo-barra" :data-situacao="t.situacao"><span :style="{ inlineSize: `${proporcao(t.final, t.nota_maxima)}%` }" /></span>
                </td>
                <td><UiBadge :label="SITUACAO[t.situacao].label" :tone="SITUACAO[t.situacao].tone" dot /></td>
              </tr>
              <tr v-if="aberta === t.turma" class="bo-detalhe">
                <td :colspan="maxPeriodos + 3">
                  <CartaoNotas :config="t" :linha="t" abrir-atividades />
                  <RouterLink :to="`/turmas/${t.turma}/notas`" class="bo-link">Abrir a turma</RouterLink>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <button v-if="arquivadas" type="button" class="bo-arq" @click="verArquivadas = !verArquivadas">{{ verArquivadas ? 'Esconder' : 'Mostrar' }} {{ arquivadas }} {{ arquivadas === 1 ? 'turma arquivada' : 'turmas arquivadas' }}</button>
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .bo-resumo { display: grid; grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr)); gap: var(--space-4) var(--space-8); padding: var(--space-4) var(--space-6); }
  .bo-resumo div { display: grid; gap: 2px; }
  .bo-resumo dd { font-size: clamp(1.8rem, 1.4rem + 1vw, 2.4rem); font-weight: 700; letter-spacing: -0.04em; line-height: 1.05; }
  .bo-resumo small { font-size: 0.42em; color: var(--color-text-muted); letter-spacing: 0; font-weight: 600; }
  .bo-resumo dd[data-alerta] { color: var(--color-warning); }
  .bo-tabela-caixa { overflow-x: auto; }
  .bo-tabela { inline-size: 100%; border-collapse: collapse; font-size: var(--text-sm); }
  .bo-tabela th, .bo-tabela td { padding: var(--space-3) var(--space-4); border-block-end: var(--line); text-align: start; vertical-align: middle; }
  .bo-tabela thead th { font: 600 var(--text-xs) / 1.2 var(--font-mono); text-transform: uppercase; letter-spacing: var(--tracking-label); color: var(--color-text-muted); background: var(--color-surface-2); white-space: nowrap; }
  .bo-tabela tbody tr:last-child > * { border-block-end: 0; }
  .bo-n { text-align: end !important; white-space: nowrap; }
  .bo-linha { cursor: pointer; }
  @media (hover: hover) { .bo-linha:hover > * { background: var(--color-surface-2); } }
  .bo-linha[data-aberta] > *, .bo-detalhe td { background: color-mix(in srgb, var(--color-accent) 6%, transparent); border-block-end: 0; }
  .bo-detalhe td { padding: var(--space-2) var(--space-4) var(--space-6); border-block-end: var(--line) !important; }
  .bo-turma { display: flex; align-items: center; gap: var(--space-3); min-inline-size: 14rem; }
  .bo-capa { flex: none; position: relative; inline-size: 2.6rem; aspect-ratio: 1; overflow: hidden; border-radius: var(--radius-sm); background: oklch(45% 0.1 var(--h)); }
  .bo-capa > * { position: absolute; inset: 0; }
  .bo-turma-texto { display: grid; gap: 2px; min-inline-size: 0; }
  .bo-nome { border: 0; padding: 0; background: none; color: var(--color-text); font: inherit; font-weight: 700; text-align: start; cursor: pointer; }
  .bo-turma-texto .muted { font-size: var(--text-xs); font-weight: 400; }
  .bo-final { display: block; font-weight: 700; font-size: var(--text-md); }
  .bo-final small { font-size: 0.75em; color: var(--color-text-muted); font-weight: 500; }
  .bo-barra { display: block; margin-block-start: 4px; margin-inline-start: auto; inline-size: 4.5rem; block-size: 3px; border-radius: 99px; background: var(--color-surface-2); overflow: hidden; }
  .bo-barra span { display: block; block-size: 100%; background: var(--color-accent); }
  .bo-barra[data-situacao="aprovado"] span { background: var(--color-success); }
  .bo-barra[data-situacao="abaixo_da_media"] span { background: var(--color-warning); }
  .bo-barra[data-situacao="reprovado"] span { background: var(--color-danger); }
  .bo-link { display: inline-block; margin-block-start: var(--space-3); color: var(--color-accent-text); font-weight: 600; }
  .bo-arq { justify-self: start; border: 0; background: none; color: var(--color-text-muted); font-weight: 600; font-size: var(--text-sm); text-decoration: underline; }
}
</style>
