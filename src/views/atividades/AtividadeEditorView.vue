<script setup lang="ts">
/**
 * Criar ou editar uma atividade (material, tarefa ou prova): blocos no meio, ajustes ao lado.
 * O gabarito das questões só existe aqui e no servidor; o aluno nunca recebe.
 */
import { computed, nextTick, reactive, ref, watch, onBeforeUnmount } from 'vue'
import { RouterLink, onBeforeRouteLeave, useRouter } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UiModal from '@/components/kit/UiModal.vue'
import UiSwitch from '@/components/kit/UiSwitch.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import BlocoEditor from '@/components/blocos/BlocoEditor.vue'
import BlocoView from '@/components/blocos/BlocoView.vue'
import CapaModal from '@/components/atividades/CapaModal.vue'
import FormatoTexto from '@/components/blocos/FormatoTexto.vue'
import ImportarQuestoes from '@/components/banco/ImportarQuestoes.vue'
import EscolherDoBanco from '@/components/banco/EscolherDoBanco.vue'
import { atividadesApi, notasApi, turmasApi, type Criterio, type Periodo, type Atividade, type AtividadeInput, type Bloco, type TipoAtividade, type FormatoAtividade, type Turma } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { BLOCOS, FORMATAVEIS, GRUPOS, chaveLocal, infoBloco, novoBloco, numerarQuestoes, type TipoBloco } from '@/composables/blocos'
import { formatoLabel, tipoLabel } from '@/composables/turma'
import type { IconName } from '@/components/kit/icons'
import { blocosDoModelo, type Modelo } from '@/composables/modelos'
import ModelosGaleria from '@/components/atividades/ModelosGaleria.vue'
import { deInputLocal, paraInputLocal } from '@/composables/format'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'

const props = defineProps<{ turmaId: number; atividadeId?: number; tipoInicial?: TipoAtividade }>()
const router = useRouter()
const toast = useToast()
const confirmar = useConfirm()

type BlocoEd = Bloco & { _k: string }
const turma = ref<Turma | null>(null)
const original = ref<Atividade | null>(null)
const carregando = ref(true)
const erro = ref('')
const salvando = ref(false)
const tentouSalvar = ref(false)
const previa = ref(false)

const form = reactive({
  tipo: (props.tipoInicial ?? null) as TipoAtividade | null,
  formato: 'padrao' as FormatoAtividade,
  inicio_em: '',
  duracao: 50 as string | number,
  titulo: '',
  descricao: '',
  topico: '',
  prazo: '',
  publicar_em: '',
  pontos: '' as string | number,
  tempo_limite: '' as string | number,
  tentativas: 1,
  embaralhar: false,
  sortear: '' as string | number,
  periodo: null as number | null,
  rubrica: [] as Criterio[],
  mostrar_resultado: 'apos_prazo' as Atividade['mostrar_resultado'],
  fixada: false,
  capa: '',
})
const blocos = ref<BlocoEd[]>([])
const periodos = ref<Periodo[]>([])
const instantaneo = ref('')
const estado = () => JSON.stringify([form, blocos.value.map(({ _k, ...b }) => b)])
const sujo = computed(() => !carregando.value && instantaneo.value !== estado())

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    const [t, a] = await Promise.all([turmasApi.obter(props.turmaId), props.atividadeId ? atividadesApi.obter(props.atividadeId) : null])
    turma.value = t
    notasApi.periodos(t.id).then((c) => (periodos.value = c.periodos)).catch(() => {})
    if (t.papel !== 'professor') {
      router.replace(`/turmas/${t.id}/atividades`)
      return
    }
    if (a) {
      original.value = a
      Object.assign(form, {
        tipo: a.tipo, formato: a.formato ?? 'padrao', inicio_em: paraInputLocal(a.inicio_em), duracao: a.duracao ?? 50, titulo: a.titulo, descricao: a.descricao, topico: a.topico,
        prazo: paraInputLocal(a.prazo), publicar_em: paraInputLocal(a.publicar_em),
        pontos: a.pontos ?? '', tempo_limite: a.tempo_limite ?? '', tentativas: a.tentativas,
        embaralhar: a.embaralhar, sortear: a.sortear ?? '', periodo: a.periodo ?? null, rubrica: structuredClone(a.rubrica ?? []), mostrar_resultado: a.mostrar_resultado, fixada: a.fixada, capa: a.capa ?? '',
      })
      blocos.value = a.blocos.map((b) => ({ ...b, dados: structuredClone(b.dados), _k: chaveLocal() }))
    } else if (form.tipo) {
      aplicarPadroes(form.tipo)
    }
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
    instantaneo.value = estado()
    zerarHistorico()
    oferecerRecuperacao()
  }
}
watch(() => [props.turmaId, props.atividadeId], carregar, { immediate: true })

function aplicarPadroes(tipo: TipoAtividade, formato: FormatoAtividade = 'padrao') {
  form.tipo = tipo
  form.formato = formato
  if (formato === 'videoaula' && !blocos.value.length) blocos.value = [novoBloco('video'), novoBloco('summary'), novoBloco('spoiler')]
  if (formato === 'aula_ao_vivo' && !blocos.value.length) blocos.value = [novoBloco('objectives'), novoBloco('text')]
  if (formato === 'prova_ao_vivo' && !blocos.value.length) {
    blocos.value = [novoBloco('question'), novoBloco('question'), novoBloco('question')]
  }
  if (formato === 'prova_ao_vivo') {
    Object.assign(form, { pontos: '', tempo_limite: '', tentativas: 1, embaralhar: false, mostrar_resultado: 'imediato' })
  } else if (tipo === 'prova') {
    Object.assign(form, { pontos: 10, tempo_limite: 40, tentativas: 1, embaralhar: true, mostrar_resultado: 'apos_prazo' })
    if (!blocos.value.length) blocos.value = [novoBloco('question')]
  } else if (tipo === 'tarefa') {
    Object.assign(form, { pontos: 10, tempo_limite: '', tentativas: 1, embaralhar: false, mostrar_resultado: 'manual' })
    if (!blocos.value.length) blocos.value = [novoBloco('text'), novoBloco('question')]
    blocos.value[1]!.dados.modo = 'discursiva'
  } else if (!blocos.value.length) {
    blocos.value = [novoBloco('heading'), novoBloco('text')]
  }
  instantaneo.value = estado()
  zerarHistorico()
}
function usarModelo(m: Modelo) {
  aplicarPadroes(m.tipo, m.formato ?? 'padrao')
  blocos.value = blocosDoModelo(m)
  if (!form.titulo) form.titulo = m.nome
  zerarHistorico()
}

/* Desfazer e refazer (Ctrl+Z / Ctrl+Shift+Z): fotos do formulário e dos blocos a cada pausa */
const historico = ref<string[]>([])
const posHist = ref(-1)
let aplicandoHist = false
let timerHist = 0
const foto = () => JSON.stringify({ form, blocos: blocos.value })
function zerarHistorico() {
  historico.value = [foto()]
  posHist.value = 0
}
function gravarHistorico() {
  const f = foto()
  if (historico.value[posHist.value] === f) return
  const h = historico.value.slice(0, posHist.value + 1)
  h.push(f)
  if (h.length > 80) h.shift()
  historico.value = h
  posHist.value = h.length - 1
}
watch([() => form, blocos], () => {
  if (aplicandoHist || carregando.value) return
  clearTimeout(timerHist)
  timerHist = window.setTimeout(gravarHistorico, 400)
}, { deep: true })
function irPara(i: number) {
  if (i < 0 || i >= historico.value.length) return
  clearTimeout(timerHist)
  aplicandoHist = true
  const { form: f, blocos: b } = JSON.parse(historico.value[i]!)
  Object.assign(form, f)
  blocos.value = b
  posHist.value = i
  nextTick(() => { aplicandoHist = false })
}
const podeDesfazer = computed(() => posHist.value > 0)
const podeRefazer = computed(() => posHist.value < historico.value.length - 1)
const desfazer = () => { gravarHistorico(); irPara(posHist.value - 1) }
const refazer = () => irPara(posHist.value + 1)

/* Cópia automática neste aparelho, para não perder nada se a aba fechar */
const chaveCopia = computed(() => `sala:editor:${props.turmaId}:${original.value?.id ?? props.atividadeId ?? 'nova'}`)
let timerCopia = 0
const guardadoAqui = ref(false)
watch(() => estado(), () => {
  if (carregando.value || !form.tipo) return
  clearTimeout(timerCopia)
  timerCopia = window.setTimeout(() => {
    try {
      if (sujo.value) localStorage.setItem(chaveCopia.value, JSON.stringify({ t: Date.now(), form, blocos: blocos.value }))
      else localStorage.removeItem(chaveCopia.value)
      guardadoAqui.value = sujo.value
    } catch { /* sem espaço ou sem storage */ }
  }, 800)
})
function apagarCopia(chave = chaveCopia.value) {
  try { localStorage.removeItem(chave) } catch { /* sem storage */ }
  guardadoAqui.value = false
}
function oferecerRecuperacao() {
  let salvo: { t: number; form: typeof form; blocos: BlocoEd[] } | null = null
  try { salvo = JSON.parse(localStorage.getItem(chaveCopia.value) ?? 'null') } catch { salvo = null }
  if (!salvo || JSON.stringify([salvo.form, salvo.blocos.map(({ _k, ...b }) => b)]) === estado()) return
  toast.show('Achei mudanças desta atividade que não foram salvas.', 'info', 12000, {
    label: 'Recuperar',
    run: () => {
      Object.assign(form, salvo!.form)
      blocos.value = salvo!.blocos
      gravarHistorico()
    },
  })
}

/* Atalhos: Ctrl+S salva, Ctrl+Z/Y desfaz e refaz, Ctrl+B/I/U formatam o bloco de texto escolhido */
function atalhos(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || previa.value || !form.tipo) return
  const k = e.key.toLowerCase()
  const el = e.target as HTMLElement | null
  const digitando = !!el && ['INPUT', 'TEXTAREA'].includes(el.tagName)
  if (k === 's') {
    e.preventDefault()
    salvar(publicada.value ? 'publicada' : 'rascunho')
  } else if ((k === 'z' || k === 'y') && !digitando) {
    e.preventDefault()
    if (k === 'y' || e.shiftKey) refazer()
    else desfazer()
  } else if ((k === 'b' || k === 'i' || k === 'u') && blocoFormatavel.value) {
    e.preventDefault()
    const b = blocoFormatavel.value
    if (k === 'b') b.dados.negrito = !((b.dados.negrito ?? b.tipo === 'heading') === true)
    else if (k === 'i') b.dados.italico = !b.dados.italico
    else b.dados.sublinhado = !b.dados.sublinhado
  }
}
window.addEventListener('keydown', atalhos)
onBeforeUnmount(() => window.removeEventListener('keydown', atalhos))

// Blocos
const numeros = computed(() => numerarQuestoes(blocos.value, (b) => b._k))
const paleta = ref(false)
const inserirEm = ref(0)
function abrirPaleta(pos: number) {
  inserirEm.value = pos
  paleta.value = true
}
function inserir(tipo: TipoBloco, pos = inserirEm.value) {
  const b = novoBloco(tipo)
  blocos.value.splice(pos, 0, b)
  paleta.value = false
  ativo.value = b._k
  requestAnimationFrame(() => {
    const el = document.getElementById(`bloco-${b._k}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el?.querySelector<HTMLElement>('.ed input:not([type=number]), .ed textarea')?.focus({ preventScroll: true })
  })
}
/* Rubrica: critérios com níveis (ex.: Ótimo 4, Bom 3, Regular 2) para corrigir trabalhos abertos */
function novoCriterio() {
  form.rubrica.push({ criterio: '', niveis: [{ nome: 'Ótimo', pontos: 4 }, { nome: 'Bom', pontos: 3 }, { nome: 'Regular', pontos: 2 }, { nome: 'Insuficiente', pontos: 0 }] })
}
const totalRubrica = computed(() => form.rubrica.reduce((s, c) => s + Math.max(0, ...c.niveis.map((n) => Number(n.pontos) || 0)), 0))

/* Questões vindas do banco ou de uma importação entram no fim, como blocos de questão */
const importando = ref(false)
const escolhendoBanco = ref(false)
function inserirQuestoes(lista: Record<string, unknown>[]) {
  const novos = lista.map((dados) => ({ tipo: 'question', dados: structuredClone(dados), _k: chaveLocal() }))
  blocos.value.push(...novos)
  toast.show(`${novos.length} ${novos.length === 1 ? 'questão adicionada' : 'questões adicionadas'}.`)
  requestAnimationFrame(() => document.getElementById(`bloco-${novos[0]?._k}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
}
const totalQuestoes = computed(() => numeros.value.size)

/* Bloco ativo (como no Google Forms): só ele mostra os campos; os outros mostram a prévia */
const ativo = ref<string | null>(null)
const indiceAtivo = computed(() => blocos.value.findIndex((b) => b._k === ativo.value))
const inserirDepoisDoAtivo = (tipo: TipoBloco) => inserir(tipo, indiceAtivo.value >= 0 ? indiceAtivo.value + 1 : blocos.value.length)
const ferramentas: TipoBloco[] = ['question', 'heading', 'text', 'image', 'image_text', 'video', 'pdf', 'flashcards', 'code']
/* Bloco de texto selecionado: é nele que a barra de formatação do topo age */
const blocoFormatavel = computed(() => {
  const b = blocos.value[indiceAtivo.value]
  return b && FORMATAVEIS.includes(b.tipo) ? b : null
})
const vazio = (b: BlocoEd) => JSON.stringify(b.dados) === JSON.stringify(novoBloco(b.tipo as TipoBloco).dados)

/* Arrastar e soltar pela alça de cima do bloco */
const pegando = ref<string | null>(null)
const arrastando = ref<number | null>(null)
const alvo = ref<number | null>(null)
function comecar(e: DragEvent, i: number) {
  arrastando.value = i
  e.dataTransfer?.setData('text/plain', String(i))
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function sobre(e: DragEvent, i: number) {
  if (arrastando.value === null) return
  e.preventDefault()
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  alvo.value = e.clientY < r.top + r.height / 2 ? i : i + 1
}
function soltar() {
  const de = arrastando.value
  let para = alvo.value
  if (de !== null && para !== null && para !== de && para !== de + 1) {
    const [b] = blocos.value.splice(de, 1)
    if (para > de) para--
    blocos.value.splice(para, 0, b!)
    ativo.value = b!._k
  }
  terminar()
}
function terminar() {
  arrastando.value = null
  alvo.value = null
  pegando.value = null
}
const capaAberta = ref(false)
function mover(i: number, delta: number) {
  const j = i + delta
  if (j < 0 || j >= blocos.value.length) return
  const [b] = blocos.value.splice(i, 1)
  blocos.value.splice(j, 0, b!)
}
function duplicar(i: number) {
  const b = blocos.value[i]!
  blocos.value.splice(i + 1, 0, { tipo: b.tipo, dados: structuredClone(JSON.parse(JSON.stringify(b.dados))), _k: chaveLocal() })
}
function remover(i: number) {
  const b = blocos.value[i]!
  gravarHistorico()
  blocos.value.splice(i, 1)
  toast.show(`Bloco apagado: ${infoBloco(b.tipo).nome.toLowerCase()}.`, 'info', 6000, { label: 'Desfazer', run: desfazer })
}

// Validação
const problemas = computed(() => {
  const lista: string[] = []
  if (!form.titulo.trim()) lista.push('Dê um título para a atividade.')
  blocos.value.forEach((b) => {
    if (b.tipo !== 'question') return
    const n = numeros.value.get(b._k)
    const d = b.dados as Record<string, any>
    if (!String(d.enunciado ?? '').trim()) lista.push(`A questão ${n} está sem enunciado.`)
    if (d.modo === 'multipla_escolha') {
      const alts = (d.alternativas ?? []) as { texto: string }[]
      if (alts.filter((a) => a.texto?.trim()).length < 2) lista.push(`A questão ${n} precisa de pelo menos duas alternativas.`)
      else if (!alts[Number(d.correta)]?.texto?.trim()) lista.push(`Marque a alternativa certa da questão ${n}.`)
    }
  })
  if (form.tipo === 'prova' && !numeros.value.size) lista.push('Uma prova precisa de pelo menos uma questão.')
  if (form.formato === 'aula_ao_vivo' && !form.inicio_em) lista.push('Escolha o dia e a hora da aula ao vivo.')
  if (form.formato === 'prova_ao_vivo' && blocos.value.some((b) => b.tipo === 'question' && !['multipla_escolha', 'verdadeiro_falso'].includes(String(b.dados.modo)))) {
    lista.push('Na prova ao vivo, use só questões de múltipla escolha ou verdadeiro ou falso.')
  }
  return lista
})

function payload(status: Atividade['status']): AtividadeInput {
  const num = (v: string | number) => (v === '' || v === null ? null : Number(v))
  return {
    turma: props.turmaId,
    tipo: form.tipo!,
    formato: form.formato,
    inicio_em: form.formato === 'aula_ao_vivo' ? deInputLocal(form.inicio_em) : null,
    duracao: form.formato === 'aula_ao_vivo' ? num(form.duracao) : null,
    titulo: form.titulo.trim(),
    descricao: form.descricao,
    topico: form.topico.trim(),
    status,
    fixada: form.fixada,
    capa: form.capa,
    prazo: form.tipo === 'material' ? null : deInputLocal(form.prazo),
    publicar_em: deInputLocal(form.publicar_em),
    pontos: form.tipo === 'material' ? null : (num(form.pontos) as unknown as string | null),
    tempo_limite: form.tipo === 'prova' ? num(form.tempo_limite) : null,
    tentativas: form.tipo === 'material' ? 1 : Math.max(1, Number(form.tentativas) || 1),
    embaralhar: form.tipo === 'prova' && form.embaralhar,
    sortear: form.tipo === 'prova' ? num(form.sortear) : null,
    periodo: form.tipo === 'material' ? null : form.periodo,
    rubrica: form.tipo === 'material' ? [] : form.rubrica.filter((c) => c.criterio.trim() || c.niveis.some((n) => n.nome.trim())),
    mostrar_resultado: form.mostrar_resultado,
    blocos: blocos.value.map(({ _k, ...b }) => b),
  }
}

async function salvar(status: Atividade['status']) {
  tentouSalvar.value = true
  if (problemas.value.length) {
    document.getElementById('problemas')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  salvando.value = true
  try {
    const dados = payload(status)
    const chaveAntes = chaveCopia.value
    const salva = original.value ? await atividadesApi.atualizar(original.value.id, dados) : await atividadesApi.criar(dados)
    apagarCopia(chaveAntes)
    original.value = salva
    blocos.value = salva.blocos.map((b) => ({ ...b, dados: structuredClone(b.dados), _k: chaveLocal() }))
    instantaneo.value = estado()
    zerarHistorico()
    toast.show(status === 'publicada' ? 'Publicada para a turma.' : 'Rascunho salvo.')
    if (status === 'publicada') router.push(`/turmas/${props.turmaId}/atividades/${salva.id}`)
    else if (!props.atividadeId) router.replace(`/turmas/${props.turmaId}/atividades/${salva.id}/editar`)
  } catch (e) {
    toast.show(errorMessage(e), 'error', 6000)
  } finally {
    salvando.value = false
  }
}

function avisarAoFechar(e: BeforeUnloadEvent) {
  if (sujo.value) e.preventDefault()
}
window.addEventListener('beforeunload', avisarAoFechar)
onBeforeUnmount(() => window.removeEventListener('beforeunload', avisarAoFechar))

onBeforeRouteLeave(async () => {
  if (!sujo.value || salvando.value) return true
  return confirmar({ title: 'Sair sem salvar?', text: 'As mudanças desta atividade vão se perder.', confirmLabel: 'Sair sem salvar', danger: true })
})

const publicada = computed(() => original.value?.status === 'publicada')
const rotuloCabeca = computed(() => {
  const f = form.formato !== 'padrao' ? formatoLabel[form.formato] : tipoLabel[form.tipo!]
  return original.value ? f : `${f === 'Material' ? 'Novo' : 'Nova'} ${f.toLowerCase()}`
})
const voltar = computed(() => (original.value ? `/turmas/${props.turmaId}/atividades/${original.value.id}` : `/turmas/${props.turmaId}/atividades`))
const tipos: { id: TipoAtividade; formato: FormatoAtividade; titulo: string; texto: string; icone: IconName }[] = [
  { id: 'material', formato: 'padrao', titulo: 'Material', texto: 'Aula, apostila, links e imagens. Para ler e estudar.', icone: 'book' },
  { id: 'tarefa', formato: 'padrao', titulo: 'Tarefa', texto: 'Exercícios com prazo. O aluno responde, anexa arquivos e você corrige.', icone: 'edit' },
  { id: 'prova', formato: 'padrao', titulo: 'Prova', texto: 'O aluno abre, responde no tempo dele e a nota sai na hora.', icone: 'checkSquare' },
  { id: 'material', formato: 'videoaula', titulo: 'Videoaula', texto: 'Um vídeo no centro, com resumo e perguntas para conferir.', icone: 'play' },
  { id: 'material', formato: 'aula_ao_vivo', titulo: 'Aula ao vivo', texto: 'Videochamada no próprio site em dia e hora marcados.', icone: 'video' },
  { id: 'prova', formato: 'prova_ao_vivo', titulo: 'Prova ao vivo', texto: 'Você projeta as perguntas e a turma responde pelo celular.', icone: 'zap' },
]
const rapidos: TipoBloco[] = ['question', 'heading', 'text', 'image', 'video', 'pdf', 'code', 'terminal', 'list']
</script>

<template>
  <div class="editor-page">
    <ApiStatus :error="erro" @retry="carregar" />
    <SkeletonBlock v-if="carregando" height="24rem" />

    <!-- Escolher o tipo -->
    <section v-else-if="!form.tipo" class="escolher" aria-labelledby="escolher-titulo">
      <RouterLink :to="voltar" class="voltar"><AppIcon name="arrowLeft" /> {{ turma?.nome }}</RouterLink>
      <h1 id="escolher-titulo" class="escolher-titulo">O que você vai lançar?</h1>
      <div class="tipos">
        <button v-for="(t, i) in tipos" :key="t.titulo" type="button" class="tipo" :data-tipo="t.id" @click="aplicarPadroes(t.id, t.formato)">
          <span class="tipo-n" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="tipo-ico" aria-hidden="true"><AppIcon :name="t.icone" /></span>
          <strong>{{ t.titulo }}</strong>
          <span class="muted">{{ t.texto }}</span>
        </button>
      </div>
      <ModelosGaleria class="modelos" @usar="usarModelo" />
    </section>

    <template v-else>
      <header class="topo">
        <RouterLink :to="voltar" class="voltar"><AppIcon name="arrowLeft" /> {{ turma?.nome }}</RouterLink>
        <div class="topo-acoes">
          <span class="hist">
            <UiButton label="Desfazer (Ctrl+Z)" icon="undo" variant="ghost" size="sm" icon-only :disabled="!podeDesfazer" @click="desfazer" />
            <UiButton label="Refazer (Ctrl+Shift+Z)" icon="redo" variant="ghost" size="sm" icon-only :disabled="!podeRefazer" @click="refazer" />
          </span>
          <span v-if="sujo" class="label muted salvo" :title="guardadoAqui ? 'Uma cópia fica guardada neste aparelho até você salvar' : undefined">{{ guardadoAqui ? 'Cópia guardada aqui' : 'Não salvo' }}</span>
          <UiButton :label="previa ? 'Voltar a editar' : 'Ver como aluno'" :icon="previa ? 'edit' : 'eye'" variant="ghost" @click="previa = !previa" />
          <UiButton v-if="!publicada" label="Salvar rascunho" :loading="salvando" @click="salvar('rascunho')" />
          <UiButton :label="publicada ? 'Salvar' : 'Publicar'" :icon="publicada ? 'check' : 'send'" variant="primary" :loading="salvando" @click="salvar('publicada')" />
        </div>
        <FormatoTexto v-if="!previa" class="topo-fmt" :dados="blocoFormatavel?.dados ?? null" :titulo="blocoFormatavel?.tipo === 'heading'" :nome="blocoFormatavel ? `Formatar ${infoBloco(blocoFormatavel.tipo).nome.toLowerCase()}` : 'Formatar'" />
      </header>

      <div class="corpo">
        <main class="principal">
          <div class="cabeca cartao-form" :data-ativo="ativo === null || undefined" @click="ativo = null">
            <div v-if="form.capa" class="capa">
              <img :src="form.capa" alt="" />
              <div class="capa-acoes">
                <UiButton label="Trocar capa" icon="image" size="sm" @click.stop="capaAberta = true" />
                <UiButton label="Tirar capa" icon="x" icon-only size="sm" @click.stop="form.capa = ''" />
              </div>
            </div>
            <div class="cabeca-dentro">
              <div class="cabeca-linha">
                <p class="label accent">{{ rotuloCabeca }}</p>
                <button v-if="!form.capa" type="button" class="add-capa" @click.stop="capaAberta = true"><AppIcon name="image" /> Adicionar capa</button>
              </div>
              <textarea
                v-model="form.titulo" class="campo-titulo" rows="1" :placeholder="`Título ${form.tipo === 'prova' ? 'da prova' : form.tipo === 'tarefa' ? 'da tarefa' : 'do material'}`"
                aria-label="Título" :aria-invalid="tentouSalvar && !form.titulo.trim()"
              />
              <textarea v-model="form.descricao" class="campo-desc" rows="2" placeholder="Instruções gerais (opcional)" aria-label="Instruções" />
            </div>
          </div>

          <div v-if="tentouSalvar && problemas.length" id="problemas" class="problemas" role="alert">
            <p class="label">Antes de salvar</p>
            <ul><li v-for="p in problemas" :key="p">{{ p }}</li></ul>
          </div>

          <!-- Prévia -->
          <div v-if="previa" class="previa">
            <p v-if="form.descricao" class="previa-desc">{{ form.descricao }}</p>
            <BlocoView v-for="b in blocos" :key="b._k" :bloco="b" :numero="numeros.get(b._k)" respondendo />
          </div>

          <!-- Edição -->
          <template v-else>
            <ol class="blocos" role="list" @dragend="terminar">
              <template v-for="(b, i) in blocos" :key="b._k">
                <li v-if="alvo === i && arrastando !== null" class="marca-soltar" aria-hidden="true" />
                <li
                  :id="`bloco-${b._k}`" class="bloco cartao-form" :data-tipo="b.tipo" :data-ativo="ativo === b._k || undefined" :data-arrastando="arrastando === i || undefined"
                  :draggable="pegando === b._k" @dragstart="comecar($event, i)" @dragover="sobre($event, i)" @drop.prevent="soltar" @click="ativo = b._k" @focusin="ativo = b._k"
                >
                  <button
                    type="button" class="alca" :aria-label="`Arrastar ${infoBloco(b.tipo).nome.toLowerCase()}`" title="Arraste para mudar a ordem"
                    @pointerdown="pegando = b._k" @pointerup="pegando = null"
                    @keydown.up.prevent="mover(i, -1)" @keydown.down.prevent="mover(i, 1)"
                  ><span aria-hidden="true">⠿</span></button>
                  <header class="bloco-topo">
                    <span class="bloco-nome label">
                      <AppIcon :name="infoBloco(b.tipo).icone" />
                      {{ b.tipo === 'question' ? `Questão ${numeros.get(b._k)}` : infoBloco(b.tipo).nome }}
                    </span>
                    <span class="bloco-acoes">
                      <UiButton label="Subir" icon="arrowUp" icon-only variant="ghost" size="sm" :disabled="i === 0" @click.stop="mover(i, -1)" />
                      <UiButton label="Descer" icon="arrowDown" icon-only variant="ghost" size="sm" :disabled="i === blocos.length - 1" @click.stop="mover(i, 1)" />
                      <UiButton label="Duplicar" icon="copy" icon-only variant="ghost" size="sm" @click.stop="duplicar(i)" />
                      <UiButton label="Apagar" icon="trash" icon-only variant="ghost" size="sm" @click.stop="remover(i)" />
                    </span>
                  </header>
                  <BlocoEditor v-if="ativo === b._k" :bloco="b" :atividade-id="original?.id" />
                  <div v-else class="bloco-previa">
                    <p v-if="vazio(b)" class="previa-vazia">Clique para preencher {{ infoBloco(b.tipo).nome.toLowerCase() }}.</p>
                    <BlocoView v-else :bloco="b" :numero="numeros.get(b._k)" />
                  </div>

                  <!-- Barra de ferramentas que acompanha o bloco ativo, como no Google Forms -->
                  <div v-if="ativo === b._k" class="ferramentas" role="toolbar" aria-label="Adicionar bloco depois deste" @click.stop>
                    <button v-for="t in ferramentas" :key="t" type="button" class="ferr" :title="infoBloco(t).nome" :aria-label="`Adicionar ${infoBloco(t).nome.toLowerCase()}`" @click="inserirDepoisDoAtivo(t)">
                      <AppIcon :name="infoBloco(t).icone" />
                    </button>
                    <button type="button" class="ferr" title="Todos os blocos" aria-label="Todos os blocos" @click="abrirPaleta(i + 1)"><AppIcon name="plus" /></button>
                  </div>
                </li>
              </template>
              <li v-if="alvo === blocos.length && arrastando !== null" class="marca-soltar" aria-hidden="true" />
            </ol>

            <div class="rapidos">
              <span class="label muted">Adicionar</span>
              <button v-for="t in rapidos" :key="t" type="button" class="rapido volume" @click="inserir(t, blocos.length)">
                <AppIcon :name="infoBloco(t).icone" /> {{ infoBloco(t).nome }}
              </button>
              <button type="button" class="rapido volume" @click="abrirPaleta(blocos.length)"><AppIcon name="apps" /> Todos os blocos</button>
              <button v-if="form.tipo !== 'material'" type="button" class="rapido volume" @click="importando = true"><AppIcon name="upload" /> Importar questões</button>
              <button v-if="form.tipo !== 'material'" type="button" class="rapido volume" @click="escolhendoBanco = true"><AppIcon name="database" /> Do banco</button>
            </div>
          </template>
        </main>

        <aside class="lateral" aria-label="Ajustes da atividade">
          <section v-if="form.formato === 'aula_ao_vivo'" class="painel painel-destaque">
            <h2 class="painel-titulo">Aula ao vivo</h2>
            <label class="ui-field">
              <span class="ui-label">Começa em</span>
              <input v-model="form.inicio_em" class="ui-input" type="datetime-local" :aria-invalid="tentouSalvar && !form.inicio_em" />
            </label>
            <label class="ui-field">
              <span class="ui-label">Duração</span>
              <span class="com-sufixo"><input v-model="form.duracao" class="ui-input" type="number" min="10" max="300" step="5" /><span class="sufixo">min</span></span>
            </label>
            <p class="dica">A chamada acontece aqui no site, com câmera, tela compartilhada, mão levantada e chat. A turma recebe o aviso e o horário entra na agenda.</p>
          </section>
          <section v-if="form.formato === 'prova_ao_vivo'" class="painel painel-destaque">
            <h2 class="painel-titulo">Prova ao vivo</h2>
            <p class="dica">Na hora da aula, abra a prova e clique em "Começar ao vivo". As perguntas aparecem na sua tela, cada aluno responde pelo celular e o placar sai no fim. Use questões de múltipla escolha ou verdadeiro ou falso.</p>
          </section>
          <section class="painel">
            <h2 class="painel-titulo">Organização</h2>
            <label class="ui-field">
              <span class="ui-label">Tópico</span>
              <input v-model="form.topico" class="ui-input" placeholder="Ex.: Unidade 1 · Vue básico" list="topicos" />
            </label>
            <UiSwitch v-model="form.fixada" label="Fixar no topo" description="Aparece primeiro na lista." />
            <label class="ui-field">
              <span class="ui-label">Publicar em</span>
              <input v-model="form.publicar_em" class="ui-input" type="datetime-local" />
              <span class="dica">Vazio: aparece assim que publicar.</span>
            </label>
          </section>

          <section v-if="form.tipo !== 'material' && form.formato !== 'prova_ao_vivo'" class="painel">
            <h2 class="painel-titulo">{{ form.tipo === 'prova' ? 'Regras da prova' : 'Entrega' }}</h2>
            <label class="ui-field">
              <span class="ui-label">{{ form.tipo === 'prova' ? 'Fecha em' : 'Prazo' }}</span>
              <input v-model="form.prazo" class="ui-input" type="datetime-local" />
            </label>
            <div class="dupla">
              <label class="ui-field">
                <span class="ui-label">Vale</span>
                <span class="com-sufixo"><input v-model="form.pontos" class="ui-input" type="number" min="0" step="0.5" /><span class="sufixo">pts</span></span>
              </label>
              <label class="ui-field">
                <span class="ui-label">Tentativas</span>
                <input v-model.number="form.tentativas" class="ui-input" type="number" min="1" max="20" />
              </label>
            </div>
            <label v-if="form.tipo === 'prova'" class="ui-field">
              <span class="ui-label">Tempo para fazer</span>
              <span class="com-sufixo"><input v-model="form.tempo_limite" class="ui-input" type="number" min="1" placeholder="Sem limite" /><span class="sufixo">min</span></span>
            </label>
            <UiSwitch v-if="form.tipo === 'prova'" v-model="form.embaralhar" label="Embaralhar questões" description="Cada aluno recebe uma ordem diferente." />
            <label v-if="form.tipo === 'prova'" class="ui-field">
              <span class="ui-label">Sortear por aluno</span>
              <span class="com-sufixo"><input v-model="form.sortear" class="ui-input" type="number" min="1" :max="totalQuestoes || undefined" placeholder="Todas" /><span class="sufixo">de {{ totalQuestoes }}</span></span>
              <span class="dica">Cada aluno recebe essa quantidade de questões, escolhidas ao acaso. A nota vira proporcional.</span>
            </label>
            <label v-if="periodos.length" class="ui-field">
              <span class="ui-label">Conta no período</span>
              <select v-model="form.periodo" class="ui-select">
                <option :value="null">Pela data do prazo</option>
                <option v-for="p in periodos" :key="p.id" :value="p.id">{{ p.nome }}</option>
              </select>
            </label>
            <label class="ui-field">
              <span class="ui-label">Aluno vê a nota</span>
              <select v-model="form.mostrar_resultado" class="ui-select">
                <option value="imediato">Assim que enviar</option>
                <option value="apos_prazo">Depois que o prazo acabar</option>
                <option value="manual">Quando eu liberar</option>
              </select>
            </label>
          </section>

          <section v-if="form.tipo !== 'material' && form.formato !== 'prova_ao_vivo'" class="painel">
            <h2 class="painel-titulo">Rubrica</h2>
            <p v-if="!form.rubrica.length" class="dica">Critérios com níveis para corrigir trabalhos abertos com o mesmo peso para todos.</p>
            <div v-for="(c, i) in form.rubrica" :key="i" class="rub">
              <div class="rub-cab">
                <input v-model="c.criterio" class="ui-input" :placeholder="`Critério ${i + 1} (ex.: Clareza)`" :aria-label="`Nome do critério ${i + 1}`" />
                <UiButton label="Tirar critério" icon="trash" variant="ghost" size="sm" icon-only @click="form.rubrica.splice(i, 1)" />
              </div>
              <div v-for="(n, j) in c.niveis" :key="j" class="rub-nivel">
                <input v-model="n.nome" class="ui-input" placeholder="Nível" :aria-label="`Nível ${j + 1}`" />
                <input v-model.number="n.pontos" class="ui-input" type="number" min="0" step="0.5" :aria-label="`Pontos do nível ${j + 1}`" />
                <button type="button" class="rub-x" :aria-label="`Tirar nível ${j + 1}`" :disabled="c.niveis.length < 2" @click="c.niveis.splice(j, 1)"><AppIcon name="x" /></button>
              </div>
              <button v-if="c.niveis.length < 6" type="button" class="rub-mais" @click="c.niveis.push({ nome: '', pontos: 0 })"><AppIcon name="plus" /> Nível</button>
            </div>
            <button v-if="form.rubrica.length < 12" type="button" class="rub-mais" @click="novoCriterio"><AppIcon name="plus" /> Adicionar critério</button>
            <p v-if="form.rubrica.length" class="dica">Somando o maior nível de cada critério: <strong>{{ totalRubrica }}</strong> pontos.</p>
          </section>

          <p v-if="form.tipo === 'prova'" class="sigilo">
            <AppIcon name="lock" />
            <span>As questões só chegam ao aluno quando ele começa, e o gabarito só depois do resultado liberado. Ninguém vê pelo navegador antes.</span>
          </p>
        </aside>
      </div>
    </template>

    <ImportarQuestoes v-model="importando" @questoes="inserirQuestoes" />
    <EscolherDoBanco v-model="escolhendoBanco" @questoes="inserirQuestoes" />
    <CapaModal v-model="capaAberta" v-model:capa="form.capa" :atividade-id="original?.id" />
    <UiModal v-model="paleta" title="Adicionar bloco" size="lg">
      <div class="paleta">
        <section v-for="g in GRUPOS" :key="g.id" class="paleta-grupo">
          <h3 class="label muted">{{ g.nome }}</h3>
          <div class="paleta-grade">
            <button v-for="b in BLOCOS.filter((x) => x.grupo === g.id)" :key="b.tipo" type="button" class="paleta-item" @click="inserir(b.tipo)">
              <span class="paleta-ico" aria-hidden="true"><AppIcon :name="b.icone" /></span>
              <span><strong>{{ b.nome }}</strong><span class="muted">{{ b.desc }}</span></span>
            </button>
          </div>
        </section>
      </div>
    </UiModal>
  </div>
</template>

<style scoped>
@layer components {
  .editor-page { display: grid; gap: var(--space-6); }
  .voltar { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font-size: var(--text-sm); text-decoration: none; }
  .voltar:hover { color: var(--color-text); }

  .escolher { display: grid; gap: var(--space-8); padding-block: var(--space-6); }
  .rub { display: grid; gap: var(--space-2); padding-block: var(--space-3); border-block-end: var(--line); }
  .rub-cab { display: grid; grid-template-columns: 1fr auto; gap: var(--space-2); align-items: center; }
  .rub-cab .ui-input { font-weight: 600; }
  .rub-nivel { display: grid; grid-template-columns: 1fr 4.5rem auto; gap: var(--space-2); align-items: center; }
  .rub-nivel .ui-input { min-block-size: 2.2rem; font-size: var(--text-sm); }
  .rub-x { display: grid; place-items: center; inline-size: 1.8rem; aspect-ratio: 1; border: 0; background: none; color: var(--color-text-muted); }
  .rub-x:disabled { opacity: 0.3; }
  .rub-mais { justify-self: start; display: inline-flex; align-items: center; gap: var(--space-1); border: 0; background: none; color: var(--color-accent-text); font-weight: 600; font-size: var(--text-sm); }
  .modelos { padding-block-start: var(--space-8); border-block-start: var(--line); }
  .hist { display: inline-flex; gap: 2px; }
  .escolher-titulo { font-size: clamp(2.2rem, 1.4rem + 3vw, 3.8rem); letter-spacing: -0.045em; line-height: 0.95; }
  .tipos { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); }
  @media (min-width: 64rem) { .tipos { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .tipo {
    position: relative; display: grid; gap: var(--space-3); align-content: start; padding: var(--space-6); min-block-size: 12rem; text-align: start;
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface);
    transition: border-color var(--dur-fast) var(--ease-ui), translate var(--dur-base) var(--ease-soft);
  }
  @media (hover: hover) { .tipo:hover { border-color: var(--color-accent); translate: 0 -3px; } }
  .tipo strong { font: 700 var(--text-xl) / 1 var(--font-display); letter-spacing: -0.03em; margin-block-start: auto; }
  .tipo-n { position: absolute; inset: var(--space-4) var(--space-6) auto auto; font: 500 var(--text-xs) / 1 var(--font-mono); color: var(--color-text-muted); }
  .tipo-ico { display: grid; place-items: center; inline-size: 3rem; aspect-ratio: 1; border-radius: var(--radius-md); background: var(--color-surface-2); }
  .tipo[data-tipo="prova"] .tipo-ico { background: color-mix(in oklch, var(--color-accent) 20%, transparent); color: var(--color-accent-text); }

  .topo {
    position: relative; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3);
    margin-inline: calc(var(--space-4) * -1); padding: var(--space-3) var(--space-4); border-block-end: var(--line);
    background: var(--color-bg);
  }
  @media (min-width: 48rem) { .topo { position: sticky; inset-block-start: var(--topbar-h, 0); } }
  .topo-fmt { flex-basis: 100%; }
  .topo-acoes { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
  .salvo { margin-inline-end: var(--space-2); }

  .corpo { display: grid; gap: var(--space-8); align-items: start; }
  @media (min-width: 64rem) { .corpo { grid-template-columns: minmax(0, 1fr) 20rem; } .lateral { position: sticky; inset-block-start: calc(var(--topbar-h, 0px) + 9.5rem); } }
  .principal { display: grid; gap: var(--space-6); min-inline-size: 0; max-inline-size: 48rem; }
  /* Cartões no estilo Google Forms: o ativo ganha a faixa azul à esquerda */
  .cartao-form {
    position: relative; border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface);
    box-shadow: 0 1px 0 oklch(0% 0 0 / 0.08); transition: border-color var(--dur-fast) var(--ease-ui), box-shadow var(--dur-base) var(--ease-soft);
  }
  .cartao-form::before {
    content: ""; position: absolute; inset-block: -1px; inset-inline-start: -1px; inline-size: 6px; border-radius: var(--radius-sm) 0 0 var(--radius-sm);
    background: var(--color-accent); opacity: 0; transition: opacity var(--dur-fast) var(--ease-ui);
  }
  .cartao-form[data-ativo] { box-shadow: 0 18px 36px -24px oklch(0% 0 0 / 0.55); }
  .cartao-form[data-ativo]::before { opacity: 1; }

  .cabeca { overflow: hidden; border-block-start: 8px solid var(--color-accent); }
  .cabeca::before { inset-block-start: -8px; }
  .cabeca-dentro { display: grid; gap: var(--space-3); padding: var(--space-6); }
  .cabeca-linha { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
  .capa { position: relative; aspect-ratio: 4 / 1; background: var(--color-surface-2); }
  .capa img { inline-size: 100%; block-size: 100%; object-fit: cover; }
  .capa-acoes { position: absolute; inset: auto var(--space-3) var(--space-3) auto; display: flex; gap: var(--space-2); }
  .add-capa { display: inline-flex; align-items: center; gap: var(--space-2); padding: var(--space-1) var(--space-3); border: 1px dashed var(--color-line); border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: var(--text-sm); font-weight: 600; }
  @media (hover: hover) { .add-capa:hover { border-color: var(--color-accent); color: var(--color-accent-text); } }
  .campo-titulo {
    inline-size: 100%; padding: 0 0 var(--space-2); border: 0; border-block-end: 1px solid transparent; background: none; resize: none; overflow: hidden; color: var(--color-text);
    font: 700 clamp(2rem, 1.4rem + 2.6vw, 3.2rem) / 1.05 var(--font-display); letter-spacing: -0.045em; field-sizing: content; transition: border-color var(--dur-fast) var(--ease-ui);
  }
  .campo-titulo:focus { outline: none; border-block-end-color: var(--color-accent); }
  .campo-titulo::placeholder, .campo-desc::placeholder { color: var(--color-text-muted); opacity: 0.6; }
  .campo-titulo[aria-invalid="true"] { text-decoration: underline wavy var(--color-danger); text-underline-offset: 0.2em; }
  .campo-desc { inline-size: 100%; padding: 0 0 var(--space-2); border: 0; border-block-end: 1px solid var(--color-line); background: none; resize: vertical; color: var(--color-text); font: inherit; field-sizing: content; min-block-size: 2.5rem; }
  .campo-desc:focus { outline: none; border-block-end-color: var(--color-accent); }
  .problemas { display: grid; gap: var(--space-2); padding: var(--space-4) var(--space-6); border-inline-start: 3px solid var(--color-danger); border-radius: var(--radius-sm); background: color-mix(in oklch, var(--color-danger) 10%, transparent); }
  .problemas .label { color: var(--color-danger); }
  .problemas ul { padding-inline-start: 1.2em; list-style: disc; }

  .blocos { display: grid; gap: var(--space-4); }
  .bloco { display: grid; gap: var(--space-4); padding: var(--space-6) var(--space-6) var(--space-6); cursor: default; }
  .bloco:not([data-ativo]) { cursor: pointer; }
  @media (hover: hover) { .bloco:not([data-ativo]):hover { border-color: color-mix(in oklch, var(--color-accent) 45%, var(--color-line)); } }
  .bloco[data-arrastando] { opacity: 0.4; }
  .marca-soltar { block-size: 4px; margin-block: calc(var(--space-2) * -1); border-radius: 2px; background: var(--color-accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-accent) 20%, transparent); }
  .alca {
    position: absolute; inset: 2px 50% auto auto; translate: 50% 0; display: grid; place-items: center; inline-size: 3rem; block-size: 1.4rem;
    border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: 1rem; line-height: 1; letter-spacing: 2px; rotate: 90deg; cursor: grab; opacity: 0.45;
    transition: opacity var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui);
  }
  .alca:active { cursor: grabbing; }
  .bloco:is(:hover, [data-ativo]) .alca, .alca:focus-visible { opacity: 1; }
  @media (hover: hover) { .alca:hover { background: color-mix(in srgb, var(--color-accent) 12%, transparent); color: var(--color-accent-text); } }
  .bloco-topo { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .bloco-nome { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); }
  .bloco[data-tipo="question"] .bloco-nome, .bloco[data-ativo] .bloco-nome { color: var(--color-accent-text); }
  .bloco-acoes { display: flex; gap: 2px; opacity: 0; transition: opacity var(--dur-fast) var(--ease-ui); }
  .bloco:is(:hover, [data-ativo]) .bloco-acoes { opacity: 1; }
  @media (hover: none) { .bloco-acoes { opacity: 1; } }
  .bloco-previa { display: grid; gap: var(--space-3); pointer-events: none; }
  .previa-vazia { color: var(--color-text-muted); font-style: italic; }

  .ferramentas {
    display: flex; flex-wrap: wrap; gap: 2px; padding: var(--space-1); justify-self: start;
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); box-shadow: 0 14px 30px -18px oklch(0% 0 0 / 0.6);
  }
  /* No desktop a barra fica numa calha reservada à direita dos cartões, sem invadir o painel lateral */
  @media (min-width: 64rem) {
    .principal { max-inline-size: 52rem; padding-inline-end: 3.75rem; }
    .ferramentas { position: absolute; inset: 0 auto auto calc(100% + var(--space-2)); flex-direction: column; flex-wrap: nowrap; }
  }
  .ferr { display: grid; place-items: center; inline-size: 2.5rem; aspect-ratio: 1; border-radius: var(--radius-full); color: var(--color-text-muted); transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { .ferr:hover { background: color-mix(in srgb, var(--color-accent) 14%, transparent); color: var(--color-accent-text); } }
  .rapidos { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); padding: var(--space-4); border: 1px dashed var(--color-line); border-radius: var(--radius-sm); }
  .rapidos .label { margin-inline-end: var(--space-2); }
  .rapido { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.25rem; padding: 0 var(--space-3); border: var(--line); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 600; }
  @media (hover: hover) { .rapido:hover { border-color: var(--color-accent); } }
  .previa { display: grid; gap: var(--space-6); padding: var(--space-6); border: 1px dashed var(--color-line); border-radius: var(--radius-sm); }
  .previa-desc { color: var(--color-text-muted); white-space: pre-line; }

  .lateral { display: grid; gap: var(--space-4); }
  .painel { display: grid; gap: var(--space-4); padding: var(--space-6); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .painel-titulo { font: 600 var(--text-xs) / 1 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; color: var(--color-text-muted); }
  .painel-destaque { border-inline-start: 3px solid var(--color-accent); }
  .painel-destaque .painel-titulo { color: var(--color-accent-text); }
  .dupla { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
  .dica { color: var(--color-text-muted); font-size: var(--text-xs); }
  .com-sufixo { position: relative; display: block; }
  .com-sufixo .ui-input { padding-inline-end: 3rem; }
  .sufixo { position: absolute; inset: 0 var(--space-3) 0 auto; display: grid; place-items: center; color: var(--color-text-muted); font: 500 var(--text-xs) / 1 var(--font-mono); pointer-events: none; }
  .sigilo { display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); padding: var(--space-4); border-radius: var(--radius-md); background: color-mix(in oklch, var(--color-accent) 10%, transparent); color: var(--color-text-muted); font-size: var(--text-sm); }
  .sigilo :deep(svg) { color: var(--color-accent-text); }

  .paleta { display: grid; gap: var(--space-6); }
  .paleta-grupo { display: grid; gap: var(--space-2); }
  .paleta-grade { display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr)); }
  .paleta-item { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: var(--space-3); padding: var(--space-3); border: var(--line); border-radius: var(--radius-md); text-align: start; }
  .paleta-item > span:last-child { display: grid; gap: 2px; font-size: var(--text-sm); }
  .paleta-item .muted { font-size: var(--text-xs); }
  @media (hover: hover) { .paleta-item:hover { border-color: var(--color-accent); background: var(--color-surface); } }
  .paleta-ico { display: grid; place-items: center; inline-size: 2.5rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-surface-2); }
}
</style>
