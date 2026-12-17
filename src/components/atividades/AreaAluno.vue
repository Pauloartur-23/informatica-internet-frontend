<script setup lang="ts">
/**
 * Lado do aluno numa tarefa ou prova: começar, responder (com salvamento automático e cronômetro),
 * entregar e ver o resultado quando o professor liberar.
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import FileDrop from '@/components/kit/FileDrop.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import BlocoView from '@/components/blocos/BlocoView.vue'
import { arquivosApi, atividadesApi, entregasApi, type Arquivo, type Atividade, type Entrega } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { numerarQuestoes, urlSegura } from '@/composables/blocos'
import { bytes, clock, dateAndTime, number } from '@/composables/format'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'

const props = defineProps<{ atividade: Atividade }>()
const emit = defineEmits<{ recarregar: [] }>()
const toast = useToast()
const confirmar = useConfirm()

const entregas = ref<Entrega[]>([])
const carregando = ref(true)
const erro = ref('')
const ehProva = computed(() => props.atividade.tipo === 'prova')
const atual = computed(() => entregas.value.find((e) => e.status === 'em_andamento') ?? null)
const ultima = computed(() => entregas.value[0] ?? null)
const restantes = computed(() => Math.max(0, props.atividade.tentativas - entregas.value.length))
const prazoPassou = computed(() => !!props.atividade.prazo && new Date(props.atividade.prazo).getTime() < Date.now())
const podeComecar = computed(() => !atual.value && restantes.value > 0 && !(ehProva.value && prazoPassou.value))
const numeros = computed(() => numerarQuestoes(props.atividade.blocos))
const questoes = computed(() => props.atividade.blocos.filter((b) => b.tipo === 'question'))

// Rascunho local das respostas
const rascunho = reactive({ respostas: {} as Record<string, unknown>, texto: '', links: [] as string[] })
const anexos = ref<Arquivo[]>([])
function preencher(e: Entrega | null) {
  rascunho.respostas = { ...(e?.respostas ?? {}) }
  saidas.value = e?.saidas ?? (Number(rascunho.respostas._saidas) || 0)
  rascunho.texto = e?.texto ?? ''
  rascunho.links = [...(e?.links ?? [])]
}

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    entregas.value = await atividadesApi.minhasEntregas(props.atividade.id)
    // Tarefa sem nenhuma entrega: já abre a primeira, para o aluno ir respondendo.
    if (!ehProva.value && !entregas.value.length && podeComecar.value) await comecar(false)
    preencher(atual.value)
    if (atual.value && !ehProva.value) anexos.value = await arquivosApi.listar({ entrega: atual.value.id }).catch(() => [])
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const comecando = ref(false)
/** Prova em andamento: abre a tela travada (tela cheia) até entregar. */
const modoProva = computed(() => ehProva.value && !!atual.value)
const saidas = ref(0)
const fora = ref(false)
function telaCheia() {
  const el = document.documentElement
  if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {})
}
function sairTelaCheia() {
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {})
}
/** Prova anulada nesta tela (2ª saída): mostra o aviso mesmo depois de a tela da prova fechar. */
const anulou = ref(false)
/**
 * Saiu da tela (trocou de aba, Alt+Tab, Esc na tela cheia): na 1ª vez avisa e pede para voltar;
 * na 2ª o servidor anula a prova e a nota fica zero.
 */
async function registrarSaida() {
  if (!modoProva.value || enviando.value || fora.value || !atual.value) return
  fora.value = true
  saidas.value++
  rascunho.respostas._saidas = saidas.value
  try {
    const e = await entregasApi.sair(atual.value.id)
    saidas.value = e.saidas ?? saidas.value
    if (e.anulada) {
      window.clearTimeout(timer)
      ultimoEnviado = JSON.stringify(rascunho)
      fora.value = false
      anulou.value = true
      entregas.value = [e, ...entregas.value.filter((x) => x.id !== e.id)]
    }
  } catch {
    /* sem internet: a saída fica no rascunho e o aviso continua na tela */
  }
}
function voltarParaProva() {
  fora.value = false
  telaCheia()
}
const aoMudarVisibilidade = () => { if (document.hidden) void registrarSaida() }
// Alt+Tab para outra janela nem sempre esconde a aba; o foco saindo da janela também conta
// (menos quando vai para um vídeo ou outro iframe dentro da própria prova).
const aoPerderFoco = () => { window.setTimeout(() => { if (!document.hasFocus() && document.activeElement?.tagName !== 'IFRAME') void registrarSaida() }, 150) }
window.addEventListener('blur', aoPerderFoco)
const aoMudarTelaCheia = () => { if (!document.fullscreenElement) void registrarSaida() }
document.addEventListener('visibilitychange', aoMudarVisibilidade)
document.addEventListener('fullscreenchange', aoMudarTelaCheia)
watch(modoProva, (v) => {
  document.documentElement.classList.toggle('prova-aberta', v)
  if (!v) { sairTelaCheia(); fora.value = false }
}, { immediate: true })
const irPara = (id?: number) => document.getElementById(`q-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
const respondida = (id?: number) => { const r = rascunho.respostas[String(id)]; return r !== undefined && r !== null && r !== '' }

async function comecar(recarregarAtividade = true) {
  if (ehProva.value && recarregarAtividade) telaCheia()
  comecando.value = true
  try {
    const e = await atividadesApi.iniciar(props.atividade.id)
    entregas.value = [e, ...entregas.value.filter((x) => x.id !== e.id)]
    preencher(e)
    // Na prova, as questões só chegam depois de começar.
    if (recarregarAtividade) emit('recarregar')
  } catch (e) {
    if (recarregarAtividade) toast.show(errorMessage(e), 'error')
  } finally {
    comecando.value = false
  }
}

// Salvamento automático
const salvo = ref<{ estado: 'ok' | 'salvando' | 'erro'; em?: string }>({ estado: 'ok' })
let timer: number | undefined
let ultimoEnviado = ''
watch(
  () => JSON.stringify(rascunho),
  (agora) => {
    if (!atual.value || agora === ultimoEnviado) return
    window.clearTimeout(timer)
    timer = window.setTimeout(salvarAgora, 900)
  },
)
async function salvarAgora() {
  if (!atual.value) return
  const corpo = JSON.stringify(rascunho)
  if (corpo === ultimoEnviado) return
  salvo.value = { estado: 'salvando' }
  try {
    await entregasApi.salvar(atual.value.id, { ...rascunho, links: rascunho.links.filter((l) => l.trim()) })
    ultimoEnviado = corpo
    salvo.value = { estado: 'ok', em: new Date().toISOString() }
  } catch {
    salvo.value = { estado: 'erro' }
  }
}
watch(atual, (e) => { if (e) ultimoEnviado = JSON.stringify(rascunho) }, { immediate: true })

// Cronômetro da prova
const agora = ref(Date.now())
const relogio = window.setInterval(() => (agora.value = Date.now()), 1000)
// Fechar a aba com resposta ainda não salva: o navegador pergunta antes
function avisarAoFechar(e: BeforeUnloadEvent) {
  if (atual.value && JSON.stringify(rascunho) !== ultimoEnviado) e.preventDefault()
}
window.addEventListener('beforeunload', avisarAoFechar)
onBeforeUnmount(() => {
  window.clearInterval(relogio)
  window.clearTimeout(timer)
  window.removeEventListener('beforeunload', avisarAoFechar)
  document.removeEventListener('visibilitychange', aoMudarVisibilidade)
  window.removeEventListener('blur', aoPerderFoco)
  document.removeEventListener('fullscreenchange', aoMudarTelaCheia)
  document.documentElement.classList.remove('prova-aberta')
  sairTelaCheia()
  // Saiu da página antes do salvamento automático: salva o que faltava
  if (atual.value && !enviando.value) void salvarAgora()
})
const restanteMs = computed(() => (atual.value?.termina_em ? new Date(atual.value.termina_em).getTime() - agora.value : null))
const restanteTexto = computed(() => {
  if (restanteMs.value === null) return ''
  const s = Math.max(0, Math.floor(restanteMs.value / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const p = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${p(m)}:${p(s % 60)}` : `${p(m)}:${p(s % 60)}`
})
const progressoTempo = computed(() => {
  if (!atual.value?.termina_em || restanteMs.value === null) return 0
  const total = new Date(atual.value.termina_em).getTime() - new Date(atual.value.iniciada_em).getTime()
  return Math.min(1, Math.max(0, 1 - restanteMs.value / total))
})
let entregouSozinho = false
watch(restanteMs, (ms) => {
  if (ms !== null && ms <= 1000 && atual.value && !enviando.value && !entregouSozinho) {
    entregouSozinho = true
    entregar(true)
  }
})

// Entregar
const respondidas = computed(() => questoes.value.filter((q) => {
  const r = rascunho.respostas[String(q.id)]
  return r !== undefined && r !== null && r !== ''
}).length)
const enviando = ref(false)
async function entregar(automatico = false) {
  if (!atual.value) return
  if (!automatico) {
    const faltam = questoes.value.length - respondidas.value
    if (ehProva.value && faltam > 0) {
      toast.show(`Responda todas as questões antes de entregar. ${faltam === 1 ? 'Falta 1' : `Faltam ${faltam}`}.`, 'error')
      const primeira = questoes.value.find((q) => !respondida(q.id))
      irPara(primeira?.id)
      return
    }
    const ok = await confirmar({
      title: ehProva.value ? 'Entregar a prova?' : 'Entregar a tarefa?',
      text: faltam > 0 ? `Ainda ${faltam === 1 ? 'falta 1 questão' : `faltam ${faltam} questões`}. Depois de entregar não dá para mudar.` : 'Depois de entregar não dá para mudar as respostas.',
      confirmLabel: 'Entregar',
    })
    if (!ok) return
  }
  enviando.value = true
  window.clearTimeout(timer)
  try {
    const e = await entregasApi.enviar(atual.value.id, { ...rascunho, links: rascunho.links.filter((l) => l.trim()) })
    entregas.value = entregas.value.map((x) => (x.id === e.id ? e : x))
    toast.show(automatico ? 'O tempo acabou. Suas respostas foram entregues.' : 'Entregue!', automatico ? 'info' : 'success', 5000)
    emit('recarregar')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    toast.show(errorMessage(err), 'error')
  } finally {
    enviando.value = false
  }
}

// Anexos da tarefa
const subindo = ref(false)
async function anexar(files: File[]) {
  if (!atual.value) return
  subindo.value = true
  try {
    for (const f of files) anexos.value.push(await arquivosApi.enviar(f, { entrega: atual.value.id }))
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    subindo.value = false
  }
}
async function tirarAnexo(a: Arquivo) {
  try {
    await arquivosApi.apagar(a.id)
    anexos.value = anexos.value.filter((x) => x.id !== a.id)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

onBeforeRouteLeave(async () => {
  await salvarAgora()
  if (modoProva.value && !enviando.value) {
    toast.show('Entregue a prova antes de sair desta tela.', 'error')
    return false
  }
  return true
})

const resultadoVisivel = computed(() => !!ultima.value?.resultado_visivel)
const quandoSai = computed(() =>
  props.atividade.mostrar_resultado === 'apos_prazo' && props.atividade.prazo
    ? `A nota aparece depois de ${dateAndTime(props.atividade.prazo)}.`
    : props.atividade.mostrar_resultado === 'manual'
      ? 'A nota aparece quando o professor liberar.'
      : 'A nota aparece depois da correção.',
)
</script>

<template>
  <div class="area-aluno">
    <ApiStatus :error="erro" @retry="carregar" />
    <SkeletonBlock v-if="carregando" height="12rem" />

    <!-- Respondendo (na prova, numa tela cheia que só fecha ao entregar) -->
    <template v-else-if="atual">
      <Teleport to="body" :disabled="!modoProva">
        <div :class="modoProva ? 'prova-tela' : 'resp'" :data-lenis-prevent="modoProva || undefined">
          <header v-if="modoProva" class="prova-topo">
            <div class="prova-nome">
              <span class="label accent">Prova em andamento</span>
              <strong>{{ atividade.titulo }}</strong>
            </div>
            <div v-if="atual.termina_em" class="cronometro" :data-pouco="restanteMs !== null && restanteMs < 5 * 60_000 || undefined" role="timer" aria-live="off">
              <AppIcon name="clock" />
              <strong class="num relogio">{{ restanteTexto }}</strong>
              <span class="barra" aria-hidden="true"><span :style="{ transform: `scaleX(${progressoTempo})` }" /></span>
            </div>
            <UiButton
              :label="respondidas < questoes.length ? `Faltam ${questoes.length - respondidas}` : 'Entregar prova'"
              icon="send" variant="primary" :loading="enviando" :disabled="respondidas < questoes.length" @click="entregar()"
            />
          </header>
          <div v-else-if="atual.termina_em" class="cronometro" :data-pouco="restanteMs !== null && restanteMs < 5 * 60_000 || undefined" role="timer" aria-live="off">
            <span class="label">Tempo</span>
            <strong class="num relogio">{{ restanteTexto }}</strong>
            <span class="barra" aria-hidden="true"><span :style="{ transform: `scaleX(${progressoTempo})` }" /></span>
            <span class="label muted">{{ respondidas }}/{{ questoes.length }}</span>
          </div>

          <div :class="modoProva ? 'prova-corpo' : 'resp-corpo'" :data-lenis-prevent="modoProva || undefined">
            <nav v-if="modoProva" class="mapa" aria-label="Questões">
              <p class="label muted">{{ respondidas }} de {{ questoes.length }} respondidas</p>
              <ol role="list">
                <li v-for="q in questoes" :key="q.id">
                  <button type="button" class="mapa-n" :data-ok="respondida(q.id) || undefined" :aria-label="`Questão ${numeros.get(q.id!)}${respondida(q.id) ? ', respondida' : ''}`" @click="irPara(q.id)">{{ numeros.get(q.id!) }}</button>
                </li>
              </ol>
              <p v-if="saidas" class="saidas"><AppIcon name="alert" /> Você já saiu da tela uma vez. Se sair de novo, a prova é cancelada e a nota fica zero.</p>
            </nav>

            <div class="conteudo">
              <BlocoView
                v-for="b in atividade.blocos" :key="b.id" v-model:resposta="rascunho.respostas[String(b.id)]"
                :bloco="b" :numero="numeros.get(b.id!)" respondendo :bloqueado="enviando"
              />

              <section v-if="!ehProva" class="sua-entrega" aria-labelledby="sua-entrega">
                <h2 id="sua-entrega" class="label">Sua entrega</h2>
                <textarea v-model="rascunho.texto" class="ui-textarea" rows="4" placeholder="Escreva aqui, se quiser (opcional)" aria-label="Texto da entrega" />
                <div class="links">
                  <div v-for="(_, i) in rascunho.links" :key="i" class="link-linha">
                    <AppIcon name="link" class="muted" />
                    <input v-model="rascunho.links[i]" class="ui-input" type="url" placeholder="https://github.com/…" :aria-label="`Link ${i + 1}`" />
                    <UiButton label="Tirar link" icon="x" icon-only variant="ghost" size="sm" @click="rascunho.links.splice(i, 1)" />
                  </div>
                  <UiButton label="Adicionar link" icon="plus" variant="ghost" size="sm" @click="rascunho.links.push('')" />
                </div>
                <ul v-if="anexos.length" class="anexos" role="list">
                  <li v-for="a in anexos" :key="a.id">
                    <AppIcon name="paperclip" /> <a :href="a.url || undefined" target="_blank" rel="noopener">{{ a.nome }}.{{ a.tipo_arquivo }}</a>
                    <span class="muted">{{ bytes(a.tamanho) }}</span>
                    <UiButton label="Tirar anexo" icon="x" icon-only variant="ghost" size="sm" @click="tirarAnexo(a)" />
                  </li>
                </ul>
                <FileDrop :hint="subindo ? 'Enviando…' : 'Arraste arquivos ou clique (até 25 MB cada)'" @files="anexar" @rejected="(n) => toast.show(`Grande demais: ${n.join(', ')}`, 'error')" />
              </section>

              <footer class="entregar">
                <span class="label muted estado" aria-live="polite">
                  <template v-if="salvo.estado === 'salvando'">Salvando…</template>
                  <template v-else-if="salvo.estado === 'erro'"><AppIcon name="wifiOff" /> Não salvou, tentando de novo</template>
                  <template v-else-if="salvo.em">Salvo às {{ clock(salvo.em) }}</template>
                  <template v-else>Salvo automático</template>
                </span>
                <UiButton
                  :label="ehProva ? (respondidas < questoes.length ? `Responda todas (${respondidas}/${questoes.length})` : 'Entregar prova') : 'Entregar tarefa'"
                  icon="send" variant="primary" :loading="enviando" :disabled="ehProva && respondidas < questoes.length" @click="entregar()"
                />
              </footer>
            </div>
          </div>

          <!-- Saiu da tela: precisa voltar para continuar -->
          <div v-if="modoProva && fora" class="fora" role="alertdialog" aria-modal="true" aria-labelledby="fora-titulo">
            <div class="fora-caixa">
              <AppIcon name="alert" />
              <h2 id="fora-titulo">Não é permitido sair da prova</h2>
              <p>Volte agora para a prova. <strong>Se sair de novo, ela é cancelada e a sua nota fica zero.</strong> O professor fica sabendo e o cronômetro continua correndo.</p>
              <UiButton label="Voltar para a prova" icon="arrowRight" variant="primary" @click="voltarParaProva" />
            </div>
          </div>
        </div>
      </Teleport>
    </template>

    <!-- Antes de começar a prova -->
    <section v-else-if="ehProva && !entregas.length" class="inicio" aria-labelledby="inicio-titulo">
      <h2 id="inicio-titulo" class="inicio-titulo">{{ podeComecar ? 'Pronto para começar?' : 'Prova encerrada' }}</h2>
      <ul class="avisos" role="list">
        <li><AppIcon name="screen" /> A prova abre em tela cheia. <strong>Não saia dela:</strong> na primeira vez que trocar de aba, usar Alt+Tab ou apertar Esc, você recebe um aviso. Na segunda, a prova é cancelada e a nota fica zero.</li>
        <li><AppIcon name="checkSquare" /> Só dá para entregar com todas as questões respondidas. Quando o tempo acabar, ela é entregue sozinha.</li>
        <li v-if="atividade.tempo_limite"><AppIcon name="clock" /> O cronômetro começa quando você clicar e não para se sair da página.</li>
        <li><AppIcon name="refresh" /> Suas respostas são salvas sozinhas. Se a internet cair, é só voltar.</li>
        <li v-if="atividade.embaralhar"><AppIcon name="layers" /> A ordem das questões é diferente para cada aluno.</li>
        <li><AppIcon name="lock" /> {{ quandoSai }}</li>
      </ul>
      <p v-if="atividade.tempo_limite" class="inicio-tempo"><AppIcon name="clock" /> <strong>{{ atividade.tempo_limite }} minutos</strong> · {{ questoes.length || '?' }} questões</p>
      <UiButton v-if="podeComecar" label="Iniciar prova" icon="play" variant="primary" :loading="comecando" @click="comecar()" />
    </section>

    <!-- Depois de entregar -->
    <template v-else-if="ultima">
      <section class="resultado" :data-visivel="resultadoVisivel || undefined" aria-labelledby="resultado-titulo">
        <div>
          <p class="label" :class="ultima.anulada ? 'perigo' : 'accent'">{{ ultima.anulada ? 'Prova cancelada' : resultadoVisivel && ultima.status === 'devolvida' ? 'Corrigida' : 'Entregue' }}{{ ultima.atrasada ? ' · com atraso' : '' }}</p>
          <h2 id="resultado-titulo" class="resultado-titulo">
            <template v-if="ultima.anulada">Nota <span class="num">0</span></template>
            <template v-else-if="resultadoVisivel && ultima.nota !== null">
              <span class="num">{{ number(Number(ultima.nota)) }}</span><span class="de">/ {{ atividade.pontos ? number(Number(atividade.pontos)) : '—' }}</span>
            </template>
            <template v-else-if="resultadoVisivel">Aguardando <em class="serif">correção</em></template>
            <template v-else>Recebido. <em class="serif">Boa!</em></template>
          </h2>
          <p class="muted">
            <template v-if="ultima.anulada">Você saiu da tela da prova duas vezes, então ela foi cancelada.</template>
            <template v-else>
              Enviado {{ ultima.enviada_em ? dateAndTime(ultima.enviada_em) : '' }}.
              <template v-if="!resultadoVisivel">{{ quandoSai }}</template>
            </template>
          </p>
        </div>
        <blockquote v-if="resultadoVisivel && ultima.comentario" class="comentario">
          <p class="label muted">Comentário do professor</p>
          <p>{{ ultima.comentario }}</p>
        </blockquote>
        <dl v-if="resultadoVisivel && atividade.rubrica?.length && ultima.correcao?._rubrica" class="rub-aluno">
          <div v-for="(c, i) in atividade.rubrica" :key="i">
            <dt>{{ c.criterio }}</dt>
            <dd>{{ c.niveis[ultima.correcao._rubrica[i] ?? -1]?.nome ?? '—' }} <span class="muted num">{{ c.niveis[ultima.correcao._rubrica[i] ?? -1]?.pontos ?? 0 }} pts</span></dd>
          </div>
        </dl>
        <UiButton v-if="podeComecar" :label="`Fazer de novo (${restantes} ${restantes === 1 ? 'tentativa' : 'tentativas'})`" icon="repeat" :loading="comecando" @click="comecar()" />
      </section>

      <div v-if="atividade.blocos.length" class="conteudo">
        <BlocoView
          v-for="b in atividade.blocos" :key="b.id" :bloco="b" :numero="numeros.get(b.id!)"
          :resposta="ultima.respostas[String(b.id)]" :correcao="resultadoVisivel ? ultima.correcao?.[String(b.id)] : null"
        />
      </div>
      <section v-if="!ehProva && (ultima.texto || ultima.links.length)" class="sua-entrega">
        <h2 class="label">O que você enviou</h2>
        <p v-if="ultima.texto" class="pre">{{ ultima.texto }}</p>
        <a v-for="l in ultima.links" :key="l" :href="urlSegura(l) || undefined" target="_blank" rel="noopener" class="link-enviado"><AppIcon name="link" /> {{ l }}</a>
      </section>
    </template>

    <p v-else class="muted">Essa atividade não está recebendo respostas.</p>

    <!-- Prova anulada nesta tela: aviso que fica por cima até a pessoa fechar -->
    <Teleport to="body">
      <div v-if="anulou" class="fora" role="alertdialog" aria-modal="true" aria-labelledby="anulada-titulo">
        <div class="fora-caixa">
          <AppIcon name="lock" />
          <h2 id="anulada-titulo">Prova cancelada</h2>
          <p>Você saiu da tela da prova pela segunda vez. A prova foi encerrada, a nota ficou <strong>zero</strong> e o professor foi avisado.</p>
          <UiButton label="Entendi" variant="primary" @click="anulou = false" />
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
@layer components {
  .area-aluno, .conteudo { display: grid; gap: var(--space-8); }
  .conteudo { gap: var(--space-6); }
  .cronometro {
    position: sticky; inset-block-start: calc(var(--header-h, 0px) + var(--space-2)); z-index: 5;
    display: grid; grid-template-columns: auto auto 1fr auto; align-items: center; gap: var(--space-4);
    padding: var(--space-3) var(--space-6); border: var(--line); border-radius: var(--radius-full);
    background: color-mix(in oklch, var(--color-bg) 90%, transparent); backdrop-filter: blur(10px);
  }
  .relogio { font: 600 var(--text-lg) / 1 var(--font-mono); }
  .barra { block-size: 4px; border-radius: 2px; background: var(--color-surface-2); overflow: hidden; }
  .barra span { display: block; block-size: 100%; background: var(--color-accent); transform-origin: left; transition: transform 1s linear; }
  .cronometro[data-pouco] { border-color: var(--color-danger); }
  .cronometro[data-pouco] .relogio { color: var(--color-danger); }
  .cronometro[data-pouco] .barra span { background: var(--color-danger); }

  .sua-entrega { display: grid; gap: var(--space-4); padding: var(--space-6); background: var(--color-surface); border-radius: var(--radius-sm); }
  .sua-entrega .label { color: var(--color-accent-text); }
  .links { display: grid; gap: var(--space-2); justify-items: start; }
  .link-linha { display: flex; align-items: center; gap: var(--space-2); inline-size: 100%; }
  .link-linha .ui-input { flex: 1; }
  .anexos { display: grid; gap: var(--space-1); font-size: var(--text-sm); }
  .anexos li { display: flex; align-items: center; gap: var(--space-2); }
  .pre { white-space: pre-line; }
  .link-enviado { display: inline-flex; align-items: center; gap: var(--space-2); word-break: break-all; }

  .entregar {
    position: sticky; inset-block-end: var(--space-4); z-index: 5;
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-6); border: var(--line); border-radius: var(--radius-full);
    background: color-mix(in oklch, var(--color-surface) 92%, transparent); backdrop-filter: blur(10px); box-shadow: var(--shadow-pop, none);
  }
  .estado { display: inline-flex; align-items: center; gap: var(--space-2); min-inline-size: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  @media (max-width: 30rem) { .entregar { padding-inline-start: var(--space-4); } .estado { font-size: 0.65rem; letter-spacing: 0.06em; } .cronometro { padding-inline: var(--space-4); gap: var(--space-3); } }

  .inicio { display: grid; gap: var(--space-6); justify-items: start; padding: var(--space-8); border-radius: var(--radius-sm); background: var(--color-surface); }
  .inicio-titulo { font-size: var(--text-xl); letter-spacing: -0.03em; }
  .avisos { display: grid; gap: var(--space-3); color: var(--color-text-muted); font-size: var(--text-sm); }
  .avisos li { display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); align-items: start; }
  .avisos :deep(svg) { color: var(--color-accent-text); margin-block-start: 2px; }

  .resp { display: grid; gap: var(--space-8); }
  .resp-corpo { display: grid; }

  /* Tela da prova */
  .prova-tela { position: fixed; inset: 0; z-index: 1000; display: grid; grid-template-rows: auto minmax(0, 1fr); background: var(--color-bg); color: var(--color-text); }
  .prova-topo { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) clamp(var(--space-4), 3vw, var(--space-8)); border-block-end: var(--line); background: var(--color-surface); }
  .prova-nome { display: grid; flex: 1; min-inline-size: 0; }
  .prova-nome strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-md); }
  .prova-topo .cronometro { position: static; grid-template-columns: auto auto 8rem; padding: var(--space-2) var(--space-4); border-radius: var(--radius-sm); }
  .prova-corpo { overflow-y: auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-8); align-items: start; padding: var(--space-8) clamp(var(--space-4), 4vw, var(--space-12)); }
  @media (width >= 64rem) { .prova-corpo { grid-template-columns: 13rem minmax(0, 46rem); justify-content: center; } .mapa { position: sticky; inset-block-start: 0; } }
  .prova-corpo .conteudo { padding-block-end: var(--space-12); }
  .prova-corpo .entregar { display: none; }
  .mapa { display: grid; gap: var(--space-3); padding: var(--space-4); border-radius: var(--radius-sm); background: var(--color-surface); }
  .mapa ol { display: grid; grid-template-columns: repeat(5, 1fr); gap: var(--space-2); }
  .mapa-n { display: grid; place-items: center; aspect-ratio: 1; border: var(--line); border-radius: var(--radius-sm); font: 600 var(--text-sm) / 1 var(--font-mono); color: var(--color-text-muted); }
  .mapa-n[data-ok] { border-color: var(--color-accent); background: var(--color-accent); color: var(--color-on-accent); }
  @media (hover: hover) { .mapa-n:not([data-ok]):hover { border-color: var(--color-accent); color: var(--color-text); } }
  .saidas { display: grid; grid-template-columns: auto 1fr; gap: var(--space-2); color: var(--color-danger); font-size: var(--text-xs); }
  .fora { position: fixed; inset: 0; z-index: 1001; display: grid; place-items: center; padding: var(--space-4); background: oklch(10% 0.02 260 / 0.8); backdrop-filter: blur(8px); }
  .fora-caixa { display: grid; gap: var(--space-4); justify-items: center; max-inline-size: 26rem; padding: var(--space-8); border-radius: var(--radius-sm); background: var(--color-surface); text-align: center; }
  .fora-caixa > :deep(svg) { inline-size: 2.5rem; block-size: 2.5rem; color: var(--color-danger); }
  .fora-caixa h2 { font-size: var(--text-lg); }
  .fora-caixa p { color: var(--color-text-muted); }
  .fora-caixa p strong { color: var(--color-text); }
  .perigo { color: var(--color-danger); }
  .inicio-tempo { display: inline-flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-accent) 14%, transparent); color: var(--color-accent-text); }
  @media (width < 40rem) { .prova-topo { flex-wrap: wrap; } .prova-topo .cronometro { grid-template-columns: auto auto 1fr; flex: 1; } }

  .resultado { display: grid; gap: var(--space-6); justify-items: start; padding: var(--space-8); border-radius: var(--radius-sm); background: var(--color-surface); }
  .resultado-titulo { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--space-3); font-size: clamp(2rem, 1.4rem + 2.4vw, 3.2rem); letter-spacing: -0.045em; line-height: 1; margin-block: var(--space-2); }
  .de { font-size: var(--text-xl); color: var(--color-text-muted); }
  .rub-aluno { display: grid; gap: var(--space-1); font-size: var(--text-sm); }
  .rub-aluno div { display: flex; justify-content: space-between; gap: var(--space-3); padding-block: var(--space-1); border-block-end: var(--line); }
  .rub-aluno dt { font-weight: 600; }
  .comentario { display: grid; gap: var(--space-2); margin: 0; padding-inline-start: var(--space-6); border-inline-start: 2px solid var(--color-accent); white-space: pre-line; }
}
</style>
