<script setup lang="ts">
/**
 * Aba Notas da turma.
 * Professor: tabela de alunos por período, nota final e situação; configura períodos e exporta planilha.
 * Aluno: as próprias notas, período a período.
 */
import { computed, inject, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ApiStatus from '@/components/app/ApiStatus.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiBadge from '@/components/kit/UiBadge.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UiDrawer from '@/components/kit/UiDrawer.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import CartaoNotas from '@/components/notas/CartaoNotas.vue'
import PeriodosModal from '@/components/notas/PeriodosModal.vue'
import GraficosTurma from '@/components/notas/GraficosTurma.vue'
import { notasApi, type ConfigNotas, type NotasTurma, type SituacaoNota } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { TURMA_KEY } from '@/composables/turma'
import { CALCULOS, SITUACAO, exportarNotas, fmtNota, pesoPct } from '@/composables/notas'
import { useToast } from '@/composables/useToast'
import '../painel/painel.css'

const { turma, souProfessor } = inject(TURMA_KEY)!
const toast = useToast()
const dados = ref<NotasTurma | null>(null)
const erro = ref('')
const configurando = ref(false)
const aberto = ref<number | null>(null)
const linhaAberta = computed(() => dados.value?.alunos.find((a) => a.aluno.id === aberto.value) ?? null)
const drawer = computed({ get: () => aberto.value !== null, set: (v) => { if (!v) aberto.value = null } })
const filtro = ref<SituacaoNota | ''>('')
const ordem = ref<'nome' | 'nota'>('nome')

async function carregar() {
  erro.value = ''
  try {
    dados.value = await notasApi.turma(turma.value.id)
  } catch (e) {
    erro.value = errorMessage(e)
  }
}
onMounted(carregar)

function salvo(c: ConfigNotas) {
  toast.show('Períodos salvos. As notas foram recalculadas.')
  if (dados.value) dados.value = { ...dados.value, ...c }
  carregar()
}

const colunas = computed(() =>
  dados.value?.periodos.length
    ? dados.value.periodos.map((p) => ({ chave: String(p.id), nome: p.nome, peso: pesoPct(dados.value!, p.peso) }))
    : [{ chave: 'geral', nome: 'Notas', peso: null }],
)
const alunos = computed(() => {
  const l = (dados.value?.alunos ?? []).filter((a) => !filtro.value || a.situacao === filtro.value)
  return ordem.value === 'nota' ? [...l].sort((a, b) => Number(b.final ?? -1) - Number(a.final ?? -1)) : l
})
const resumo = computed(() => {
  const l = dados.value?.alunos ?? []
  const com = l.filter((a) => a.final !== null)
  const media = com.length ? com.reduce((s, a) => s + Number(a.final), 0) / com.length : null
  const conta = (s: SituacaoNota) => l.filter((a) => a.situacao === s).length
  return { media, total: l.length, aprovado: conta('aprovado'), abaixo: conta('abaixo_da_media') + conta('reprovado'), sem: conta('sem_notas') }
})
const nomeCalculo = computed(() => CALCULOS.find((c) => c.id === dados.value?.calculo_notas)?.nome ?? '')
const minha = computed(() => dados.value?.alunos[0] ?? null)
</script>

<template>
  <div class="tn">
    <ApiStatus :error="erro" @retry="carregar" />
    <SkeletonBlock v-if="!dados && !erro" height="18rem" />

    <!-- Aluno -->
    <template v-else-if="dados && !souProfessor">
      <section v-if="minha" class="tn-caixa">
        <CartaoNotas :config="dados" :linha="minha" abrir-atividades />
      </section>
      <p class="tn-regra muted"><AppIcon name="info" /> {{ nomeCalculo }}<template v-if="dados.periodos.length"> de {{ dados.periodos.length }} períodos</template>. Nota máxima {{ fmtNota(dados.nota_maxima) }}, média para aprovar {{ fmtNota(dados.media_aprovacao) }}. <RouterLink to="/boletim">Ver boletim completo</RouterLink></p>
    </template>

    <!-- Professor -->
    <template v-else-if="dados">
      <header class="tn-topo">
        <dl class="tn-resumo">
          <div><dt class="label muted">Média da turma</dt><dd class="num">{{ fmtNota(resumo.media) }}</dd></div>
          <div><dt class="label muted">Aprovados</dt><dd class="num">{{ resumo.aprovado }}<small> / {{ resumo.total }}</small></dd></div>
          <div><dt class="label muted">Abaixo da média</dt><dd class="num">{{ resumo.abaixo }}</dd></div>
          <div><dt class="label muted">Cálculo</dt><dd class="tn-calc">{{ nomeCalculo }}<small v-if="dados.periodos.length"> · {{ dados.periodos.length }} períodos</small></dd></div>
        </dl>
        <div class="tn-acoes">
          <UiButton label="Períodos e cálculo" icon="settings" @click="configurando = true" />
          <UiButton label="Baixar planilha" icon="download" variant="ghost" :disabled="!dados.alunos.length" @click="exportarNotas(dados)" />
        </div>
      </header>

      <div v-if="!dados.periodos.length" class="tn-aviso">
        <AppIcon name="calendar" />
        <p><strong>Divida o ano em períodos</strong> para ter nota de cada semestre, trimestre ou bimestre, com peso diferente em cada um.</p>
        <UiButton label="Configurar" size="sm" variant="primary" @click="configurando = true" />
      </div>

      <GraficosTurma v-if="dados.alunos.length" :dados="dados" />

      <EmptyState v-if="!dados.alunos.length" icon="users" title="Nenhum aluno ainda" text="Quando os alunos entrarem com o código da turma, as notas deles aparecem aqui." />
      <template v-else>
        <div class="tn-filtros">
          <div class="painel-filtros">
            <button type="button" class="painel-filtro" :aria-pressed="!filtro" @click="filtro = ''">Todos <span class="n">{{ resumo.total }}</span></button>
            <button v-for="(s, k) in SITUACAO" :key="k" type="button" class="painel-filtro" :aria-pressed="filtro === k" @click="filtro = k">{{ s.label }}</button>
          </div>
          <label class="tn-ordem"><span class="muted">Ordenar</span>
            <select v-model="ordem" class="ui-select"><option value="nome">Por nome</option><option value="nota">Maior nota</option></select>
          </label>
        </div>

        <div class="tn-tabela-caixa">
          <table class="tn-tabela">
            <thead>
              <tr>
                <th scope="col">Aluno</th>
                <th v-for="c in colunas" :key="c.chave" scope="col" class="tn-n">{{ c.nome }}<small v-if="c.peso !== null" class="tn-peso">peso {{ c.peso }}%</small></th>
                <th scope="col" class="tn-n">Final</th>
                <th scope="col">Situação</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in alunos" :key="a.aluno.id" class="tn-linha" @click="aberto = a.aluno.id">
                <th scope="row">
                  <span class="tn-aluno"><UserAvatar :name="a.aluno.nome" size="sm" /><button type="button" class="tn-nome">{{ a.aluno.nome }}</button></span>
                </th>
                <td v-for="c in colunas" :key="c.chave" class="tn-n num" :data-baixa="a.notas_periodos[c.chave] != null && Number(a.notas_periodos[c.chave]) < Number(dados.media_aprovacao) || undefined">{{ fmtNota(a.notas_periodos[c.chave]) }}</td>
                <td class="tn-n num tn-final">{{ fmtNota(a.final) }}</td>
                <td><UiBadge :label="SITUACAO[a.situacao].label" :tone="SITUACAO[a.situacao].tone" dot /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <UiDrawer v-model="drawer" :title="linhaAberta?.aluno.nome ?? ''" :description="linhaAberta?.aluno.email" size="lg">
        <CartaoNotas v-if="linhaAberta" :config="dados" :linha="linhaAberta" abrir-atividades />
      </UiDrawer>
      <PeriodosModal v-model="configurando" :config="dados" @salvo="salvo" />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .tn { display: grid; gap: var(--space-4); min-inline-size: 0; }
  .tn > * { min-inline-size: 0; }
  .tn-caixa { padding: var(--space-6); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .tn-regra { display: flex; gap: var(--space-2); align-items: baseline; flex-wrap: wrap; font-size: var(--text-sm); }
  .tn-regra a { color: var(--color-accent-text); font-weight: 600; }
  .tn-topo { display: flex; justify-content: space-between; align-items: end; gap: var(--space-4); flex-wrap: wrap; }
  .tn-resumo { display: flex; gap: var(--space-4) var(--space-8); flex-wrap: wrap; }
  .tn-resumo div { display: grid; gap: 2px; }
  .tn-resumo dd { font-size: clamp(1.5rem, 1.2rem + 0.8vw, 2rem); font-weight: 700; letter-spacing: -0.03em; line-height: 1.1; }
  .tn-resumo small { font-size: 0.55em; color: var(--color-text-muted); }
  .tn-resumo .tn-calc { font-size: var(--text-md); font-weight: 600; letter-spacing: 0; padding-block-start: 0.35rem; }
  .tn-calc small { font-size: var(--text-xs); color: var(--color-text-muted); }
  .tn-acoes { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  .tn-aviso { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; padding: var(--space-3) var(--space-4); border: 1px dashed color-mix(in srgb, var(--color-accent) 55%, transparent); border-radius: var(--radius-sm); font-size: var(--text-sm); }
  .tn-aviso p { flex: 1 1 18rem; }
  .tn-aviso > :first-child { color: var(--color-accent-text); }
  .tn-filtros { display: flex; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; align-items: center; }
  .tn-ordem { display: flex; align-items: center; gap: var(--space-2); font-size: var(--text-sm); }
  .tn-ordem .ui-select { inline-size: auto; }
  .tn-tabela-caixa { overflow-x: auto; border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .tn-tabela { inline-size: 100%; border-collapse: collapse; font-size: var(--text-sm); }
  .tn-tabela th, .tn-tabela td { padding: var(--space-3) var(--space-4); border-block-end: var(--line); text-align: start; white-space: nowrap; }
  .tn-tabela thead th { vertical-align: bottom; font: 600 var(--text-xs) / 1.2 var(--font-mono); text-transform: uppercase; letter-spacing: var(--tracking-label); color: var(--color-text-muted); background: var(--color-surface-2); }
  .tn-tabela tbody th { font-weight: 600; }
  .tn-tabela tbody tr:last-child > * { border-block-end: 0; }
  .tn-n { text-align: end !important; }
  .tn-tabela td[data-baixa] { color: var(--color-danger); }
  .tn-final { font-weight: 700; font-size: var(--text-md); }
  .tn-aluno { display: inline-flex; align-items: center; gap: var(--space-2); }
  .tn-peso { display: block; margin-block-start: 2px; font-size: 0.9em; color: var(--color-accent-text); letter-spacing: 0.04em; }
  .tn-linha { cursor: pointer; }
  .tn-nome { border: 0; padding: 0; background: none; color: inherit; font: inherit; cursor: pointer; text-align: start; }
  @media (hover: hover) { .tn-linha:hover > * { background: var(--color-surface-2); } }
}
</style>
