<script setup lang="ts">
/**
 * Importar questões: o professor cola um texto ou manda um arquivo (.txt, .md, .csv, .pdf),
 * o servidor separa em questões e aqui ele escolhe quais quer antes de confirmar.
 */
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/kit/UiModal.vue'
import UiButton from '@/components/kit/UiButton.vue'
import FileDrop from '@/components/kit/FileDrop.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import QuestaoResumo from './QuestaoResumo.vue'
import { bancosApi } from '@/api/sala'
import { errorMessage } from '@/api/errors'

const props = withDefaults(defineProps<{ confirmar?: string }>(), { confirmar: 'Adicionar' })
const aberto = defineModel<boolean>({ default: false })
const emit = defineEmits<{ questoes: [lista: Record<string, unknown>[]] }>()

const modo = ref<'texto' | 'arquivo'>('texto')
const texto = ref('')
const arquivo = ref<File | null>(null)
const analisando = ref(false)
const erro = ref('')
const achadas = ref<Record<string, unknown>[] | null>(null)
const marcadas = ref<Set<number>>(new Set())

watch(aberto, (v) => {
  if (!v) return
  achadas.value = null
  erro.value = ''
})

const EXEMPLO = `1) Qual tag cria um link em HTML?
a) <div>
b) <a> *
c) <p>

2) CSS significa Cascading Style Sheets.
Resposta: V

3) O comando [[git commit]] grava as mudanças no repositório.`

async function analisar() {
  erro.value = ''
  analisando.value = true
  try {
    const r = await bancosApi.analisar(modo.value === 'arquivo' && arquivo.value ? { arquivo: arquivo.value } : { texto: texto.value })
    achadas.value = r.questoes
    marcadas.value = new Set(r.questoes.map((_q, i) => i))
    if (!r.questoes.length) erro.value = 'Não achei nenhuma questão. Numere cada uma (1., 2) ou Questão 1) e ponha as alternativas em linhas com a), b)…'
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    analisando.value = false
  }
}
function alternar(i: number) {
  const s = new Set(marcadas.value)
  if (s.has(i)) s.delete(i)
  else s.add(i)
  marcadas.value = s
}
const pronto = computed(() => (modo.value === 'texto' ? texto.value.trim().length > 5 : !!arquivo.value))
function confirmarEscolha() {
  emit('questoes', (achadas.value ?? []).filter((_q, i) => marcadas.value.has(i)))
  aberto.value = false
  texto.value = ''
  arquivo.value = null
}
</script>

<template>
  <UiModal v-model="aberto" title="Importar questões" description="Cole as questões ou mande um arquivo. Eu separo uma por uma e você escolhe quais entram." size="lg">
    <div v-if="!achadas" class="imp">
      <div class="imp-abas" role="tablist">
        <button type="button" role="tab" class="imp-aba" :aria-selected="modo === 'texto'" @click="modo = 'texto'"><AppIcon name="type" /> Colar texto</button>
        <button type="button" role="tab" class="imp-aba" :aria-selected="modo === 'arquivo'" @click="modo = 'arquivo'"><AppIcon name="upload" /> Mandar arquivo</button>
      </div>
      <label v-if="modo === 'texto'" class="ui-field">
        <span class="ui-label">Questões</span>
        <textarea v-model="texto" class="ui-textarea imp-texto" rows="12" :placeholder="EXEMPLO" />
      </label>
      <template v-else>
        <FileDrop accept=".txt,.md,.csv,.pdf,text/plain,text/markdown,text/csv,application/pdf" :multiple="false" :max-bytes="8 * 1024 * 1024" hint="PDF, Markdown, CSV ou texto, até 8 MB" @files="(f) => (arquivo = f[0] ?? null)" />
        <p v-if="arquivo" class="imp-arquivo"><AppIcon name="fileText" /> {{ arquivo.name }}</p>
      </template>
      <details class="imp-dicas">
        <summary>Como escrever para eu entender</summary>
        <ul>
          <li>Numere cada questão: <code>1.</code>, <code>2)</code> ou <code>Questão 3</code>.</li>
          <li>Alternativas em linhas com <code>a)</code>, <code>(b)</code> ou <code>- [x]</code>. Marque a certa com <code>*</code> ou com uma linha <code>Resposta: b</code>.</li>
          <li>Verdadeiro ou falso: <code>Resposta: V</code>. Lacunas: escreva a resposta entre <code>[[ ]]</code>.</li>
          <li>CSV: <code>enunciado;a;b;c;d;correta;pontos</code>. Valor diferente: <code>Pontos: 2</code>.</li>
        </ul>
      </details>
      <p v-if="erro" class="imp-erro" role="alert">{{ erro }}</p>
    </div>

    <div v-else class="imp">
      <p class="imp-conta"><strong class="num">{{ achadas.length }}</strong> {{ achadas.length === 1 ? 'questão encontrada' : 'questões encontradas' }} · <span class="num">{{ marcadas.size }}</span> marcadas</p>
      <ul class="imp-lista">
        <li v-for="(q, i) in achadas" :key="i" class="imp-item" :data-off="!marcadas.has(i) || undefined">
          <input :id="`imp-${i}`" type="checkbox" class="ui-check" :checked="marcadas.has(i)" @change="alternar(i)" />
          <label :for="`imp-${i}`" class="imp-q"><QuestaoResumo :dados="q" :numero="i + 1" /></label>
        </li>
      </ul>
      <p v-if="erro" class="imp-erro" role="alert">{{ erro }}</p>
    </div>

    <template #footer>
      <template v-if="!achadas">
        <UiButton label="Cancelar" variant="ghost" @click="aberto = false" />
        <UiButton label="Separar questões" variant="primary" icon="zap" :loading="analisando" :disabled="!pronto" @click="analisar" />
      </template>
      <template v-else>
        <UiButton label="Voltar" variant="ghost" @click="achadas = null" />
        <UiButton :label="`${props.confirmar} ${marcadas.size}`" variant="primary" icon="plus" :disabled="!marcadas.size" @click="confirmarEscolha" />
      </template>
    </template>
  </UiModal>
</template>

<style scoped>
@layer components {
  .imp { display: grid; gap: var(--space-4); }
  .imp-abas { display: inline-flex; gap: 2px; padding: 3px; border: var(--line); border-radius: var(--radius-sm); justify-self: start; }
  .imp-aba { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.2rem; padding: 0 var(--space-3); border: 0; border-radius: calc(var(--radius-sm) - 2px); background: transparent; color: var(--color-text-muted); font-weight: 600; font-size: var(--text-sm); }
  .imp-aba[aria-selected="true"] { background: var(--color-surface-2); color: var(--color-text); }
  .imp-texto { font-family: var(--font-mono); font-size: var(--text-sm); min-block-size: 14rem; }
  .imp-arquivo { display: flex; align-items: center; gap: var(--space-2); font-weight: 600; }
  .imp-dicas { font-size: var(--text-sm); color: var(--color-text-muted); }
  .imp-dicas summary { cursor: pointer; font-weight: 600; color: var(--color-text); }
  .imp-dicas ul { display: grid; gap: var(--space-1); margin-block-start: var(--space-2); padding-inline-start: var(--space-4); }
  .imp-dicas code { font-family: var(--font-mono); font-size: 0.92em; padding: 0 3px; border-radius: 3px; background: var(--color-surface-2); color: var(--color-text); }
  .imp-erro { color: var(--color-danger); font-size: var(--text-sm); }
  .imp-conta { color: var(--color-text-muted); }
  .imp-conta strong { color: var(--color-text); }
  .imp-lista { display: grid; gap: var(--space-2); list-style: none; padding: 0; max-block-size: 55vh; overflow: auto; }
  .imp-item { display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); align-items: start; padding: var(--space-3) var(--space-4); background: var(--color-surface); border-radius: var(--radius-sm); transition: opacity var(--dur-fast) var(--ease-ui); }
  .imp-item[data-off] { opacity: 0.5; }
  .imp-item .ui-check { margin-block-start: 3px; }
  .imp-q { cursor: pointer; min-inline-size: 0; }
}
</style>
