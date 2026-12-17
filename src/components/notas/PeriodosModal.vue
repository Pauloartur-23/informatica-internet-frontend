<script setup lang="ts">
/** Professor monta os períodos (semestres, trimestres...), o peso de cada um e como a média é calculada. */
import { computed, reactive, ref, watch } from 'vue'
import UiModal from '@/components/kit/UiModal.vue'
import UiButton from '@/components/kit/UiButton.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { notasApi, type CalculoNotas, type ConfigNotas, type Periodo } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { CALCULOS, pesoPct } from '@/composables/notas'

const props = defineProps<{ config: ConfigNotas }>()
const aberto = defineModel<boolean>({ default: false })
const emit = defineEmits<{ salvo: [c: ConfigNotas] }>()

const f = reactive({ calculo_notas: 'media_ponderada' as CalculoNotas, nota_maxima: '10', media_aprovacao: '6', periodos: [] as Periodo[] })
const salvando = ref(false)
const erro = ref('')
watch(aberto, (v) => {
  if (!v) return
  erro.value = ''
  Object.assign(f, {
    calculo_notas: props.config.calculo_notas,
    nota_maxima: String(Number(props.config.nota_maxima)),
    media_aprovacao: String(Number(props.config.media_aprovacao)),
    periodos: props.config.periodos.map((p) => ({ ...p, peso: String(Number(p.peso)) })),
  })
})

const ano = new Date().getFullYear()
const MODELOS = [
  { nome: '2 semestres', lista: [['1º semestre', `${ano}-02-01`, `${ano}-07-15`], ['2º semestre', `${ano}-07-16`, `${ano}-12-20`]] },
  { nome: '3 trimestres', lista: [['1º trimestre', `${ano}-02-01`, `${ano}-05-15`], ['2º trimestre', `${ano}-05-16`, `${ano}-08-31`], ['3º trimestre', `${ano}-09-01`, `${ano}-12-20`]] },
  { nome: '4 bimestres', lista: [['1º bimestre', `${ano}-02-01`, `${ano}-04-15`], ['2º bimestre', `${ano}-04-16`, `${ano}-07-10`], ['3º bimestre', `${ano}-07-25`, `${ano}-09-30`], ['4º bimestre', `${ano}-10-01`, `${ano}-12-20`]] },
]
function usarModelo(m: (typeof MODELOS)[number]) {
  f.periodos = m.lista.map(([nome, inicio, fim]) => ({ nome: nome!, peso: '1', inicio: inicio!, fim: fim! }))
}
function adicionar() {
  f.periodos.push({ nome: `${f.periodos.length + 1}º período`, peso: '1', inicio: null, fim: null })
}
const pct = (peso: string | number) => pesoPct({ calculo_notas: f.calculo_notas, periodos: f.periodos }, peso)
const somaMax = computed(() => (f.calculo_notas === 'soma' ? Number(f.nota_maxima) : null))

async function salvar() {
  salvando.value = true
  erro.value = ''
  try {
    const c = await notasApi.salvarPeriodos(props.config.turma, {
      calculo_notas: f.calculo_notas,
      nota_maxima: f.nota_maxima,
      media_aprovacao: f.media_aprovacao,
      periodos: f.periodos.map((p) => ({ ...p, inicio: p.inicio || null, fim: p.fim || null })),
    })
    emit('salvo', c)
    aberto.value = false
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    salvando.value = false
  }
}
</script>

<template>
  <UiModal v-model="aberto" title="Períodos e cálculo da nota" description="Divida o ano do jeito da sua escola. Cada atividade conta no período do prazo dela, ou no que você escolher no editor." size="lg">
    <div class="pm">
      <fieldset class="pm-calc">
        <legend class="ui-label">Como a nota final é calculada</legend>
        <label v-for="c in CALCULOS" :key="c.id" class="pm-opcao" :data-on="f.calculo_notas === c.id || undefined">
          <input v-model="f.calculo_notas" type="radio" name="calculo" :value="c.id" />
          <span><strong>{{ c.nome }}</strong><small>{{ c.desc }}</small></span>
        </label>
      </fieldset>

      <div class="pm-dupla">
        <label class="ui-field"><span class="ui-label">Nota máxima</span><input v-model="f.nota_maxima" class="ui-input" type="number" min="1" step="0.5" /></label>
        <label class="ui-field"><span class="ui-label">Média para aprovar</span><input v-model="f.media_aprovacao" class="ui-input" type="number" min="0" step="0.5" /></label>
      </div>
      <p v-if="somaMax" class="pm-dica"><AppIcon name="info" /> Na soma, cada período fica limitado a {{ somaMax }} e a final é a soma de todos. Ajuste a nota máxima para o total do ano (ex.: 100).</p>

      <div class="pm-per-cab">
        <h3 class="ui-label">Períodos</h3>
        <div class="pm-modelos">
          <span class="muted">Começar com:</span>
          <button v-for="m in MODELOS" :key="m.nome" type="button" class="pm-modelo" @click="usarModelo(m)">{{ m.nome }}</button>
        </div>
      </div>
      <p v-if="!f.periodos.length" class="pm-vazio muted">Sem períodos, a turma tem uma nota só, com todas as atividades.</p>
      <ol v-else class="pm-lista">
        <li v-for="(p, i) in f.periodos" :key="i" class="pm-linha" :data-sem-peso="f.calculo_notas !== 'media_ponderada' || undefined">
          <label class="ui-field pm-nome"><span class="ui-label">Nome</span><input v-model="p.nome" class="ui-input" maxlength="60" /></label>
          <label v-if="f.calculo_notas === 'media_ponderada'" class="ui-field pm-peso"><span class="ui-label">Peso</span><span class="pm-peso-campo"><input v-model="p.peso" class="ui-input" type="number" min="0" step="0.5" /><span class="pm-pct num">{{ pct(p.peso) }}%</span></span></label>
          <label class="ui-field"><span class="ui-label">Começa</span><input v-model="p.inicio" class="ui-input" type="date" /></label>
          <label class="ui-field"><span class="ui-label">Termina</span><input v-model="p.fim" class="ui-input" type="date" /></label>
          <UiButton label="Tirar período" icon="trash" variant="ghost" icon-only class="pm-tirar" @click="f.periodos.splice(i, 1)" />
        </li>
      </ol>
      <button type="button" class="pm-mais" @click="adicionar"><AppIcon name="plus" /> Adicionar período</button>
      <p v-if="erro" class="pm-erro" role="alert">{{ erro }}</p>
    </div>
    <template #footer>
      <UiButton label="Cancelar" variant="ghost" @click="aberto = false" />
      <UiButton label="Salvar" variant="primary" :loading="salvando" @click="salvar" />
    </template>
  </UiModal>
</template>

<style scoped>
@layer components {
  .pm { display: grid; gap: var(--space-4); }
  .pm-calc { display: grid; gap: var(--space-2); border: 0; padding: 0; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); }
  .pm-calc legend { margin-block-end: var(--space-2); }
  .pm-opcao { display: flex; gap: var(--space-2); align-items: start; padding: var(--space-3); border: var(--line); border-radius: var(--radius-sm); cursor: pointer; }
  .pm-opcao[data-on] { border-color: var(--color-accent); background: color-mix(in srgb, var(--color-accent) 9%, transparent); }
  .pm-opcao input { margin-block-start: 3px; accent-color: var(--color-accent); }
  .pm-opcao span { display: grid; gap: 2px; }
  .pm-opcao small { color: var(--color-text-muted); font-size: var(--text-xs); }
  .pm-dupla { display: grid; grid-template-columns: repeat(2, minmax(0, 12rem)); gap: var(--space-3); }
  .pm-dica { display: flex; gap: var(--space-2); font-size: var(--text-sm); color: var(--color-text-muted); }
  .pm-per-cab { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); flex-wrap: wrap; border-block-start: var(--line); padding-block-start: var(--space-4); }
  .pm-modelos { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; font-size: var(--text-sm); }
  .pm-modelo { min-block-size: 2rem; padding: 0 var(--space-3); border: var(--line); border-radius: var(--radius-sm); background: transparent; color: var(--color-text); font-size: var(--text-sm); font-weight: 600; }
  @media (hover: hover) { .pm-modelo:hover { border-color: var(--color-accent); } }
  .pm-lista { display: grid; gap: var(--space-3); list-style: none; padding: 0; }
  .pm-linha { display: grid; grid-template-columns: 1fr 1fr auto; gap: var(--space-2); align-items: end; padding: var(--space-3); border: var(--line); border-radius: var(--radius-sm); }
  .pm-nome { grid-column: 1 / 3; }
  .pm-tirar { grid-column: 3; grid-row: 1; }
  @media (width >= 48rem) {
    .pm-linha { grid-template-columns: minmax(10rem, 1.4fr) 8rem 1fr 1fr auto; padding: 0; border: 0; }
    .pm-linha + .pm-linha .ui-label { display: none; }
    .pm-lista { gap: var(--space-2); }
    .pm-linha[data-sem-peso] { grid-template-columns: minmax(10rem, 1.4fr) 1fr 1fr auto; }
    .pm-nome { grid-column: auto; }
    .pm-tirar { grid-column: auto; grid-row: auto; }
  }
  .pm-peso-campo { display: flex; align-items: center; gap: var(--space-2); }
  .pm-peso-campo .ui-input { min-inline-size: 0; }
  .pm-pct { flex: none; font-size: var(--text-xs); color: var(--color-accent-text); font-weight: 600; }
  .pm-mais { justify-self: start; display: inline-flex; align-items: center; gap: var(--space-1); border: 0; background: none; color: var(--color-accent-text); font-weight: 600; font-size: var(--text-sm); }
  .pm-erro { color: var(--color-danger); font-size: var(--text-sm); }
}
</style>
