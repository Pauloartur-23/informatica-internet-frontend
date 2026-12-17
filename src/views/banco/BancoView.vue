<script setup lang="ts">
/**
 * Banco de questões do professor: bancos à esquerda, questões do banco escolhido à direita.
 * Questões entram por importação (texto, .md, .csv, .pdf) e são usadas nas provas, com sorteio por aluno.
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UiModal from '@/components/kit/UiModal.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import QuestaoResumo from '@/components/banco/QuestaoResumo.vue'
import ImportarQuestoes from '@/components/banco/ImportarQuestoes.vue'
import { bancosApi, type Banco, type QuestaoBanco } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { MODOS, nomeModo } from '@/composables/blocos'
import { relative } from '@/composables/format'
import '../painel/painel.css'

const toast = useToast()
const confirmar = useConfirm()
const bancos = ref<Banco[] | null>(null)
const atual = ref<number | null>(null)
const questoes = ref<QuestaoBanco[] | null>(null)
const erro = ref('')
const busca = ref('')
const filtroModo = ref('')

async function carregar() {
  erro.value = ''
  try {
    bancos.value = await bancosApi.listar()
    if (!atual.value && bancos.value.length) atual.value = bancos.value[0]!.id
  } catch (e) {
    erro.value = errorMessage(e)
  }
}
onMounted(carregar)
watch(atual, async (id) => {
  questoes.value = null
  if (!id) return
  try {
    questoes.value = await bancosApi.questoes(id)
  } catch (e) {
    erro.value = errorMessage(e)
  }
})
const banco = computed(() => bancos.value?.find((b) => b.id === atual.value) ?? null)
const visiveis = computed(() => {
  const t = busca.value.trim().toLowerCase()
  return (questoes.value ?? []).filter((q) =>
    (!filtroModo.value || q.dados.modo === filtroModo.value) &&
    (!t || JSON.stringify(q.dados).toLowerCase().includes(t)))
})
const porModo = computed(() => {
  const m = new Map<string, number>()
  for (const q of questoes.value ?? []) m.set(String(q.dados.modo ?? 'discursiva'), (m.get(String(q.dados.modo ?? 'discursiva')) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
})
const pontosTotal = computed(() => (questoes.value ?? []).reduce((s, q) => s + Number(q.dados.pontos ?? 1), 0))

/* Criar e renomear */
const formBanco = reactive({ aberto: false, id: 0, nome: '', descricao: '', salvando: false })
function novoBanco() { Object.assign(formBanco, { aberto: true, id: 0, nome: '', descricao: '' }) }
function editarBanco() {
  if (banco.value) Object.assign(formBanco, { aberto: true, id: banco.value.id, nome: banco.value.nome, descricao: banco.value.descricao })
}
async function salvarBanco() {
  if (!formBanco.nome.trim()) return
  formBanco.salvando = true
  try {
    const dados = { nome: formBanco.nome.trim(), descricao: formBanco.descricao.trim() }
    const b = formBanco.id ? await bancosApi.atualizar(formBanco.id, dados) : await bancosApi.criar(dados)
    await carregar()
    atual.value = b.id
    formBanco.aberto = false
    toast.show(formBanco.id ? 'Banco atualizado.' : 'Banco criado. Agora importe as questões.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    formBanco.salvando = false
  }
}
async function apagarBanco() {
  if (!banco.value) return
  const ok = await confirmar({ title: `Apagar “${banco.value.nome}”?`, text: `As ${banco.value.total} questões do banco somem. Provas que já usaram essas questões continuam iguais.`, confirmLabel: 'Apagar banco', danger: true })
  if (!ok) return
  try {
    await bancosApi.apagar(banco.value.id)
    atual.value = null
    await carregar()
    toast.show('Banco apagado.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

/* Importar */
const importando = ref(false)
async function adicionar(lista: Record<string, unknown>[]) {
  if (!atual.value || !lista.length) return
  try {
    const novas = await bancosApi.adicionar(atual.value, lista)
    questoes.value = [...(questoes.value ?? []), ...novas]
    const b = bancos.value?.find((x) => x.id === atual.value)
    if (b) b.total += novas.length
    toast.show(`${novas.length} ${novas.length === 1 ? 'questão adicionada' : 'questões adicionadas'}.`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

/* Editar uma questão */
const LETRAS = 'abcdefghij'
const edicao = ref<{ q: QuestaoBanco; dados: Record<string, any> } | null>(null)
const editando = computed({ get: () => !!edicao.value, set: (v) => { if (!v) edicao.value = null } })
function editar(q: QuestaoBanco) { edicao.value = { q, dados: structuredClone(q.dados) as Record<string, any> } }
async function salvarQuestao() {
  if (!edicao.value) return
  const { q, dados } = edicao.value
  if (dados.modo === 'multipla_escolha') dados.semGabarito = false
  try {
    const nova = await bancosApi.atualizarQuestao(q.id, dados)
    questoes.value = (questoes.value ?? []).map((x) => (x.id === q.id ? nova : x))
    edicao.value = null
    toast.show('Questão salva.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
async function apagarQuestao(q: QuestaoBanco) {
  try {
    await bancosApi.apagarQuestao(q.id)
    questoes.value = (questoes.value ?? []).filter((x) => x.id !== q.id)
    const b = bancos.value?.find((x) => x.id === atual.value)
    if (b) b.total -= 1
    toast.show('Questão apagada.', 'success', 5000)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
</script>

<template>
  <div class="painel">
    <PaginaTopo title="Banco de questões" text="Guarde suas questões e sorteie uma prova diferente para cada aluno.">
      <UiButton label="Novo banco" icon="plus" variant="primary" @click="novoBanco" />
    </PaginaTopo>
    <ApiStatus :error="erro" @retry="carregar" />

    <SkeletonBlock v-if="!bancos && !erro" height="20rem" />
    <section v-else-if="bancos && !bancos.length" class="painel-caixa bq-vazio">
      <div class="bq-vazio-texto">
        <p class="label muted">Como funciona</p>
        <h2 class="bq-vazio-titulo">Mande suas questões do jeito que já estão.</h2>
        <ol class="bq-passos">
          <li><span class="num">01</span><div><strong>Crie um banco</strong><p>Um por matéria ou por unidade.</p></div></li>
          <li><span class="num">02</span><div><strong>Importe</strong><p>Cole o texto ou mande PDF, Markdown ou CSV. Eu separo questão por questão.</p></div></li>
          <li><span class="num">03</span><div><strong>Sorteie na prova</strong><p>Cada aluno recebe questões diferentes do mesmo banco.</p></div></li>
        </ol>
        <UiButton label="Criar o primeiro banco" icon="plus" variant="primary" @click="novoBanco" />
      </div>
    </section>

    <div v-else-if="bancos" class="bq">
      <nav class="bq-bancos" aria-label="Bancos">
        <button v-for="b in bancos" :key="b.id" type="button" class="bq-banco" :aria-current="b.id === atual || undefined" @click="atual = b.id">
          <span class="bq-banco-icone"><AppIcon name="database" /></span>
          <span class="bq-banco-texto">
            <strong>{{ b.nome }}</strong>
            <span class="muted">{{ b.total }} {{ b.total === 1 ? 'questão' : 'questões' }} · {{ relative(b.atualizado_em) }}</span>
          </span>
        </button>
      </nav>

      <section v-if="banco" class="bq-conteudo">
        <header class="bq-cab painel-caixa">
          <div class="bq-cab-texto">
            <h2 class="bq-titulo">{{ banco.nome }}</h2>
            <p v-if="banco.descricao" class="muted">{{ banco.descricao }}</p>
            <dl class="bq-numeros">
              <div><dt class="label muted">Questões</dt><dd class="num">{{ questoes?.length ?? banco.total }}</dd></div>
              <div><dt class="label muted">Pontos</dt><dd class="num">{{ pontosTotal }}</dd></div>
              <div v-for="[m, n] in porModo.slice(0, 3)" :key="m"><dt class="label muted">{{ nomeModo(m) }}</dt><dd class="num">{{ n }}</dd></div>
            </dl>
          </div>
          <div class="bq-cab-acoes">
            <UiButton label="Importar questões" icon="upload" variant="primary" @click="importando = true" />
            <UiButton label="Renomear" icon="edit" variant="ghost" icon-only @click="editarBanco" />
            <UiButton label="Apagar banco" icon="trash" variant="ghost" icon-only @click="apagarBanco" />
          </div>
        </header>

        <div v-if="questoes?.length" class="bq-filtros">
          <input v-model="busca" class="ui-input bq-busca" type="search" placeholder="Buscar nas questões" aria-label="Buscar nas questões" />
          <div class="painel-filtros">
            <button type="button" class="painel-filtro" :aria-pressed="!filtroModo" @click="filtroModo = ''">Todas</button>
            <button v-for="[m, n] in porModo" :key="m" type="button" class="painel-filtro" :aria-pressed="filtroModo === m" @click="filtroModo = m">{{ nomeModo(m) }} <span class="n">{{ n }}</span></button>
          </div>
        </div>

        <SkeletonBlock v-if="!questoes" height="14rem" />
        <EmptyState v-else-if="!questoes.length" icon="upload" title="Banco vazio" text="Importe uma lista de questões. Pode ser um PDF de prova antiga, um Markdown, um CSV ou texto colado.">
          <UiButton label="Importar questões" icon="upload" variant="primary" @click="importando = true" />
        </EmptyState>
        <p v-else-if="!visiveis.length" class="muted">Nenhuma questão com esse filtro.</p>
        <ol v-else class="bq-lista">
          <li v-for="q in visiveis" :key="q.id" class="bq-q painel-caixa">
            <QuestaoResumo :dados="q.dados" :numero="questoes.indexOf(q) + 1" />
            <div class="bq-q-acoes">
              <UiButton label="Editar questão" icon="edit" variant="ghost" size="sm" icon-only @click="editar(q)" />
              <UiButton label="Apagar questão" icon="trash" variant="ghost" size="sm" icon-only @click="apagarQuestao(q)" />
            </div>
          </li>
        </ol>
      </section>
    </div>

    <ImportarQuestoes v-model="importando" confirmar="Guardar" @questoes="adicionar" />

    <UiModal v-model="formBanco.aberto" :title="formBanco.id ? 'Renomear banco' : 'Novo banco'" size="sm">
      <form id="form-banco" class="form-grid" @submit.prevent="salvarBanco">
        <label class="ui-field"><span class="ui-label">Nome</span><input v-model="formBanco.nome" class="ui-input" required maxlength="120" placeholder="Ex.: HTML e CSS · Unidade 1" /></label>
        <label class="ui-field"><span class="ui-label">Descrição</span><textarea v-model="formBanco.descricao" class="ui-textarea" rows="2" placeholder="Opcional" /></label>
      </form>
      <template #footer>
        <UiButton label="Cancelar" variant="ghost" @click="formBanco.aberto = false" />
        <UiButton :label="formBanco.id ? 'Salvar' : 'Criar banco'" variant="primary" type="submit" :loading="formBanco.salvando" :disabled="!formBanco.nome.trim()" @click="salvarBanco" />
      </template>
    </UiModal>

    <UiModal v-model="editando" title="Editar questão" size="md">
      <div v-if="edicao" class="form-grid">
        <label class="ui-field"><span class="ui-label">Tipo</span>
          <select v-model="edicao.dados.modo" class="ui-select">
            <option v-for="m in MODOS.filter((x) => ['multipla_escolha', 'verdadeiro_falso', 'discursiva', 'lacunas'].includes(x.id))" :key="m.id" :value="m.id">{{ m.nome }}</option>
          </select>
        </label>
        <label v-if="edicao.dados.modo !== 'lacunas'" class="ui-field"><span class="ui-label">Enunciado</span><textarea v-model="edicao.dados.enunciado" class="ui-textarea" rows="3" /></label>
        <label v-else class="ui-field"><span class="ui-label">Texto com [[lacunas]]</span><textarea v-model="edicao.dados.texto" class="ui-textarea" rows="3" /></label>
        <fieldset v-if="edicao.dados.modo === 'multipla_escolha'" class="bq-alts">
          <legend class="ui-label">Alternativas (marque a certa)</legend>
          <label v-for="(a, i) in (edicao.dados.alternativas ?? [])" :key="i" class="bq-alt">
            <input v-model="edicao.dados.correta" type="radio" name="certa" :value="i" />
            <span class="bq-letra">{{ LETRAS[Number(i)] }}</span>
            <input v-model="a.texto" class="ui-input" />
          </label>
          <button type="button" class="bq-mais" @click="(edicao.dados.alternativas ??= []).push({ texto: '' })"><AppIcon name="plus" /> Alternativa</button>
        </fieldset>
        <div v-else-if="edicao.dados.modo === 'verdadeiro_falso'" class="painel-filtros">
          <button type="button" class="painel-filtro" :aria-pressed="edicao.dados.respostaVf === true" @click="edicao.dados.respostaVf = true">Verdadeiro</button>
          <button type="button" class="painel-filtro" :aria-pressed="edicao.dados.respostaVf === false" @click="edicao.dados.respostaVf = false">Falso</button>
        </div>
        <label v-else-if="edicao.dados.modo === 'discursiva'" class="ui-field"><span class="ui-label">Resposta esperada</span><textarea v-model="edicao.dados.respostaEsperada" class="ui-textarea" rows="2" /></label>
        <label class="ui-field bq-pontos"><span class="ui-label">Pontos</span><input v-model.number="edicao.dados.pontos" class="ui-input" type="number" min="0" step="0.5" /></label>
      </div>
      <template #footer>
        <UiButton label="Cancelar" variant="ghost" @click="edicao = null" />
        <UiButton label="Salvar questão" variant="primary" @click="salvarQuestao" />
      </template>
    </UiModal>
  </div>
</template>

<style scoped>
@layer components {
  .bq { display: grid; gap: var(--space-6); align-items: start; }
  .bq-bancos { display: flex; gap: var(--space-2); overflow-x: auto; scrollbar-width: thin; }
  .bq-banco {
    flex: none; display: flex; align-items: center; gap: var(--space-3); min-inline-size: 15rem; padding: var(--space-3);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); color: var(--color-text); text-align: start;
    transition: border-color var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui);
  }
  .bq-banco[aria-current] { border-color: var(--color-accent); background: color-mix(in srgb, var(--color-accent) 10%, var(--color-surface)); }
  @media (hover: hover) { .bq-banco:not([aria-current]):hover { border-color: color-mix(in srgb, var(--color-accent) 45%, transparent); } }
  .bq-banco-icone { display: grid; place-items: center; inline-size: 2.4rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-accent-text); }
  .bq-banco-texto { display: grid; gap: 2px; min-inline-size: 0; }
  .bq-banco-texto strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bq-banco-texto span { font-size: var(--text-xs); }
  .bq-conteudo { display: grid; gap: var(--space-4); min-inline-size: 0; }
  .bq-cab { display: flex; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap; padding: var(--space-6); }
  .bq-cab-texto { display: grid; gap: var(--space-2); }
  .bq-titulo { font-size: clamp(1.35rem, 1.1rem + 0.8vw, 1.8rem); letter-spacing: -0.03em; line-height: 1.1; }
  .bq-numeros { display: flex; gap: var(--space-3) var(--space-6); flex-wrap: wrap; margin-block-start: var(--space-2); }
  .bq-numeros div { display: grid; gap: 2px; }
  .bq-numeros dd { font-size: 1.35rem; font-weight: 700; }
  .bq-cab-acoes { display: flex; gap: var(--space-2); align-items: start; }
  .bq-filtros { display: flex; gap: var(--space-3); flex-wrap: wrap; align-items: center; }
  .bq-busca { flex: 1 1 14rem; max-inline-size: 22rem; }
  .bq-lista { display: grid; gap: var(--space-2); list-style: none; padding: 0; }
  .bq-q { display: grid; grid-template-columns: 1fr auto; gap: var(--space-3); padding: var(--space-4) var(--space-5, 1.25rem); }
  .bq-q-acoes { display: flex; gap: var(--space-1); align-items: start; }
  .bq-vazio { padding: clamp(1.5rem, 4vw, 3rem); }
  .bq-vazio-texto { display: grid; gap: var(--space-4); max-inline-size: 44rem; justify-items: start; }
  .bq-vazio-titulo { font-size: clamp(1.6rem, 1.2rem + 1.4vw, 2.4rem); letter-spacing: -0.04em; line-height: 1.05; }
  .bq-passos { display: grid; gap: var(--space-4); list-style: none; padding: 0; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); inline-size: 100%; }
  .bq-passos li { display: flex; gap: var(--space-3); }
  .bq-passos .num { font-family: var(--font-mono); color: var(--color-accent-text); font-weight: 700; }
  .bq-passos p { color: var(--color-text-muted); font-size: var(--text-sm); }
  .bq-alts { display: grid; gap: var(--space-2); border: 0; padding: 0; }
  .bq-alt { display: grid; grid-template-columns: auto auto 1fr; gap: var(--space-2); align-items: center; }
  .bq-letra { font-family: var(--font-mono); text-transform: uppercase; color: var(--color-text-muted); }
  .bq-mais { justify-self: start; display: inline-flex; align-items: center; gap: var(--space-1); border: 0; background: none; color: var(--color-accent-text); font-weight: 600; font-size: var(--text-sm); }
  .bq-pontos { max-inline-size: 8rem; }
  @media (width >= 64rem) {
    .bq { grid-template-columns: 17rem 1fr; }
    .bq-bancos { flex-direction: column; overflow: visible; position: sticky; inset-block-start: calc(var(--topbar-h) + var(--space-4)); }
    .bq-banco { min-inline-size: 0; }
  }
}
</style>
