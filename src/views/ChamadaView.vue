<script setup lang="ts">
/**
 * Videochamada no próprio site. Cada pessoa se liga direto às outras pelo navegador (WebRTC em malha);
 * o servidor só repassa os sinais de conexão. Uma ida ao servidor por segundo leva o estado (mão, câmera,
 * microfone, tela) e traz quem está na sala, os sinais endereçados a mim e o chat.
 *
 * Para evitar que duas pessoas mandem oferta ao mesmo tempo, quem tem o id menor faz a oferta.
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import ChatLista from '@/components/conversa/ChatLista.vue'
import { chamadasApi, conversasApi, type Chamada, type MensagemGrupo, type PessoaChamada, type SinalRecebido } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{ id: number }>()
const router = useRouter()
const toast = useToast()
const confirmar = useConfirm()
const auth = useAuthStore()

const ICE: RTCConfiguration = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] }

const chamada = ref<Chamada | null>(null)
const erro = ref('')
const fase = ref<'saguao' | 'sala' | 'fim'>('saguao')
const eu = computed(() => auth.user?.id ?? 0)

/* Mídia local */
const local = shallowRef<MediaStream | null>(null)
const tela = shallowRef<MediaStream | null>(null)
const micLigado = ref(true)
const camLigada = ref(true)
const semCamera = ref(false)
const semMidia = ref('')
const mao = ref(false)

async function pegarMidia() {
  semMidia.value = ''
  try {
    local.value = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: { width: { ideal: 1280 }, height: { ideal: 720 } } })
  } catch {
    try {
      local.value = await navigator.mediaDevices.getUserMedia({ audio: true })
      semCamera.value = true
      camLigada.value = false
    } catch {
      local.value = new MediaStream()
      semCamera.value = true
      camLigada.value = false
      micLigado.value = false
      semMidia.value = 'Não conseguimos usar sua câmera nem seu microfone. Você ainda pode assistir e usar o chat.'
    }
  }
  aplicarLigados()
}
function aplicarLigados() {
  local.value?.getAudioTracks().forEach((t) => (t.enabled = micLigado.value))
  local.value?.getVideoTracks().forEach((t) => (t.enabled = camLigada.value))
}
function alternarMic() {
  if (!local.value?.getAudioTracks().length) return toast.show('Sem microfone disponível.', 'info')
  micLigado.value = !micLigado.value
  aplicarLigados()
}
function alternarCam() {
  if (semCamera.value) return toast.show('Sem câmera disponível.', 'info')
  camLigada.value = !camLigada.value
  aplicarLigados()
}

/* Conexões com cada pessoa */
interface Par { pc: RTCPeerConnection; fila: RTCIceCandidateInit[]; ofereci: boolean }
const pares = new Map<number, Par>()
const remotos = reactive(new Map<number, MediaStream>())
const saida: { para: number; tipo: string; dados: unknown }[] = []

function videoAtual() {
  return tela.value?.getVideoTracks()[0] ?? local.value?.getVideoTracks()[0] ?? null
}
function criarPar(outro: number): Par {
  const pc = new RTCPeerConnection(ICE)
  const par: Par = { pc, fila: [], ofereci: false }
  const stream = local.value
  const audio = stream?.getAudioTracks()[0]
  if (audio && stream) pc.addTrack(audio, stream)
  else pc.addTransceiver('audio', { direction: 'sendrecv' })
  const video = videoAtual()
  if (video) pc.addTrack(video, tela.value ?? stream ?? new MediaStream([video]))
  else pc.addTransceiver('video', { direction: 'sendrecv' })

  pc.onicecandidate = (e) => { if (e.candidate) saida.push({ para: outro, tipo: 'ice', dados: e.candidate.toJSON() }) }
  pc.ontrack = (e) => {
    const atual = remotos.get(outro) ?? new MediaStream()
    if (!atual.getTracks().includes(e.track)) atual.addTrack(e.track)
    remotos.set(outro, new MediaStream(atual.getTracks()))
  }
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') fecharPar(outro)
  }
  pares.set(outro, par)
  return par
}
function fecharPar(outro: number) {
  const par = pares.get(outro)
  if (par) {
    par.pc.onconnectionstatechange = null
    par.pc.close()
  }
  pares.delete(outro)
  remotos.delete(outro)
}
async function oferecer(outro: number) {
  const par = pares.get(outro) ?? criarPar(outro)
  par.ofereci = true
  const oferta = await par.pc.createOffer()
  await par.pc.setLocalDescription(oferta)
  saida.push({ para: outro, tipo: 'offer', dados: { type: oferta.type, sdp: oferta.sdp } })
}
async function tratarSinal(s: SinalRecebido) {
  const dados = s.dados as Record<string, unknown>
  if (s.tipo === 'offer') {
    // Toda oferta é uma conexão nova (a tela troca a trilha sem renegociar), então recomeça do zero.
    if (pares.has(s.de)) fecharPar(s.de)
    const par = criarPar(s.de)
    await par.pc.setRemoteDescription(dados as unknown as RTCSessionDescriptionInit)
    for (const c of par.fila.splice(0)) await par.pc.addIceCandidate(c).catch(() => {})
    const resposta = await par.pc.createAnswer()
    await par.pc.setLocalDescription(resposta)
    saida.push({ para: s.de, tipo: 'answer', dados: { type: resposta.type, sdp: resposta.sdp } })
  } else if (s.tipo === 'answer') {
    const par = pares.get(s.de)
    if (par && par.pc.signalingState === 'have-local-offer') {
      await par.pc.setRemoteDescription(dados as unknown as RTCSessionDescriptionInit)
      for (const c of par.fila.splice(0)) await par.pc.addIceCandidate(c).catch(() => {})
    }
  } else if (s.tipo === 'ice') {
    const par = pares.get(s.de)
    if (!par) return
    if (par.pc.remoteDescription) await par.pc.addIceCandidate(dados as RTCIceCandidateInit).catch(() => {})
    else par.fila.push(dados as RTCIceCandidateInit)
  } else if (s.tipo === 'renegociar' && eu.value < s.de) {
    fecharPar(s.de)
  }
}

/* Compartilhar a tela: troca a trilha de vídeo enviada para todos, sem renegociar */
async function trocarVideo(track: MediaStreamTrack | null) {
  for (const { pc } of pares.values()) {
    const sender = pc.getTransceivers().find((t) => t.receiver.track?.kind === 'video')?.sender
    if (sender) await sender.replaceTrack(track).catch(() => {})
  }
}
async function alternarTela() {
  if (tela.value) return pararTela()
  try {
    tela.value = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
    const track = tela.value.getVideoTracks()[0]!
    track.onended = () => pararTela()
    await trocarVideo(track)
  } catch {
    tela.value = null
  }
}
async function pararTela() {
  tela.value?.getTracks().forEach((t) => t.stop())
  tela.value = null
  await trocarVideo(local.value?.getVideoTracks()[0] ?? null)
}

/* Ciclo com o servidor */
const pessoas = ref<PessoaChamada[]>([])
const mensagens = ref<MensagemGrupo[]>([])
let depoisSinal = 0
let primeiraVez = true
const entradas = new Map<number, string>()
let depoisMsg = 0
let timer: number | undefined
let ocupado = false

async function ciclo() {
  if (ocupado || fase.value !== 'sala') return
  ocupado = true
  const enviar = saida.splice(0)
  try {
    const r = await chamadasApi.sinal(props.id, {
      mao: mao.value, microfone: micLigado.value, camera: camLigada.value, tela: !!tela.value,
      sinais: enviar, depois_sinal: depoisSinal, depois_msg: depoisMsg, novo: primeiraVez,
    })
    primeiraVez = false
    if (r.encerrada) {
      sairDaSala('A chamada foi encerrada.')
      return
    }
    pessoas.value = r.pessoas
    if (r.mensagens.length) {
      mensagens.value = [...mensagens.value, ...r.mensagens.filter((m) => !mensagens.value.some((x) => x.id === m.id))]
      depoisMsg = Math.max(depoisMsg, ...r.mensagens.map((m) => m.id))
      if (!painel.value && r.mensagens.some((m) => m.autor !== eu.value)) novasNoChat.value += r.mensagens.filter((m) => m.autor !== eu.value).length
    }
    for (const s of r.sinais) {
      depoisSinal = Math.max(depoisSinal, s.id)
      await tratarSinal(s).catch(() => {})
    }
    // Quem saiu da sala: fecha a conexão. Quem chegou: o de id menor oferece.
    const presentes = new Set(r.pessoas.map((p) => p.id))
    for (const outro of [...pares.keys()]) if (!presentes.has(outro)) fecharPar(outro)
    // Quem saiu e voltou ganha uma conexão nova.
    for (const p of r.pessoas) {
      if (entradas.get(p.id) && entradas.get(p.id) !== p.entrou_em) fecharPar(p.id)
      entradas.set(p.id, p.entrou_em)
    }
    for (const p of r.pessoas) {
      if (p.id === eu.value || pares.has(p.id)) continue
      if (eu.value < p.id) await oferecer(p.id).catch(() => {})
    }
    erro.value = ''
  } catch (e) {
    saida.unshift(...enviar)
    erro.value = errorMessage(e)
  } finally {
    ocupado = false
  }
}

async function entrar() {
  if (!local.value) await pegarMidia()
  fase.value = 'sala'
  await ciclo()
  timer = window.setInterval(ciclo, 1000)
}
function limpar() {
  window.clearInterval(timer)
  for (const outro of [...pares.keys()]) fecharPar(outro)
  local.value?.getTracks().forEach((t) => t.stop())
  tela.value?.getTracks().forEach((t) => t.stop())
}
function sairDaSala(aviso?: string) {
  limpar()
  fase.value = 'fim'
  if (aviso) toast.show(aviso, 'info')
}
async function sair() {
  chamadasApi.sair(props.id).catch(() => {})
  sairDaSala()
  router.push(chamada.value ? `/turmas/${chamada.value.turma}` : '/turmas')
}
async function encerrar() {
  if (!(await confirmar({ title: 'Encerrar para todos?', text: 'A chamada termina e ninguém consegue mais entrar.', confirmLabel: 'Encerrar', danger: true }))) return
  try {
    await chamadasApi.encerrar(props.id)
    sairDaSala()
    router.push(`/turmas/${chamada.value?.turma}`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

onMounted(async () => {
  try {
    chamada.value = await chamadasApi.obter(props.id)
    document.title = `${chamada.value.titulo} · Chamada`
    if (!chamada.value.ativa) fase.value = 'fim'
    else await pegarMidia()
  } catch (e) {
    erro.value = errorMessage(e)
  }
})
onBeforeUnmount(() => {
  if (fase.value === 'sala') chamadasApi.sair(props.id).catch(() => {})
  limpar()
})

/* Painel lateral: chat ou pessoas */
const painel = ref<'chat' | 'pessoas' | null>(null)
const novasNoChat = ref(0)
function abrirPainel(p: 'chat' | 'pessoas') {
  painel.value = painel.value === p ? null : p
  if (painel.value === 'chat') novasNoChat.value = 0
}
const enviandoMsg = ref(false)
async function enviarMsg(texto: string, respondeA: number | null) {
  if (!chamada.value) return
  enviandoMsg.value = true
  try {
    const m = await conversasApi.enviar(chamada.value.turma, texto, { chamada: props.id, responde_a: respondeA })
    mensagens.value = [...mensagens.value, m]
    depoisMsg = Math.max(depoisMsg, m.id)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    enviandoMsg.value = false
  }
}

/* Palco: quem compartilha a tela vai para o destaque */
const euPessoa = computed(() => pessoas.value.find((p) => p.id === eu.value))
const outros = computed(() => pessoas.value.filter((p) => p.id !== eu.value))
const destaque = computed(() => (tela.value ? eu.value : outros.value.find((p) => p.tela)?.id ?? null))
const maos = computed(() => pessoas.value.filter((p) => p.mao).sort((a, b) => a.nome.localeCompare(b.nome)))
const souProfessor = computed(() => chamada.value?.professor ?? false)
const nomeDe = (id: number) => pessoas.value.find((p) => p.id === id)?.nome ?? auth.user?.name ?? 'Você'

/** Liga um <video> ao stream sem recriar o elemento. */
const ligar = (stream: MediaStream | null | undefined, mudo = false) => (el: unknown) => {
  const v = el as HTMLVideoElement | null
  if (!v) return
  if (v.srcObject !== (stream ?? null)) v.srcObject = stream ?? null
  v.muted = mudo
}
const streamDe = (id: number) => (id === eu.value ? (tela.value ?? local.value) : remotos.get(id))
const temVideo = (id: number) => {
  if (id === eu.value) return !!tela.value || (camLigada.value && !semCamera.value)
  const p = pessoas.value.find((x) => x.id === id)
  return !!p && (p.camera || p.tela) && !!remotos.get(id)?.getVideoTracks().length
}

async function abaixarMao(id: number) {
  if (id === eu.value) { mao.value = false; return }
  await chamadasApi.abaixarMao(props.id, id).catch(() => {})
}

const copiado = ref(false)
async function copiarLink() {
  await navigator.clipboard?.writeText(location.href)
  copiado.value = true
  setTimeout(() => (copiado.value = false), 1600)
}
</script>

<template>
  <div class="ch" :data-painel="painel || undefined">
    <!-- Saguão: confere câmera e microfone antes de entrar -->
    <section v-if="fase === 'saguao'" class="ch-saguao">
      <div class="ch-previa">
        <video v-if="local && camLigada && !semCamera" :ref="ligar(local, true)" autoplay playsinline muted class="ch-espelho" />
        <div v-else class="ch-sem-video"><UserAvatar :name="auth.user?.name || auth.user?.email || 'Você'" :foto="auth.user?.foto" size="xl" /></div>
        <div class="ch-previa-botoes">
          <button type="button" class="ch-botao" :data-desligado="!micLigado || undefined" :aria-pressed="micLigado" @click="alternarMic">
            <AppIcon :name="micLigado ? 'mic' : 'micOff'" /><span class="visually-hidden">{{ micLigado ? 'Desligar microfone' : 'Ligar microfone' }}</span>
          </button>
          <button type="button" class="ch-botao" :data-desligado="!camLigada || undefined" :aria-pressed="camLigada" @click="alternarCam">
            <AppIcon :name="camLigada ? 'video' : 'videoOff'" /><span class="visually-hidden">{{ camLigada ? 'Desligar câmera' : 'Ligar câmera' }}</span>
          </button>
        </div>
      </div>
      <div class="ch-saguao-texto">
        <p class="ch-rotulo">{{ chamada?.turma_nome ?? 'Chamada' }}</p>
        <h1>{{ chamada?.titulo ?? 'Carregando…' }}</h1>
        <p v-if="chamada" class="ch-sub">{{ chamada.pessoas ? `${chamada.pessoas} ${chamada.pessoas === 1 ? 'pessoa já está' : 'pessoas já estão'} na sala.` : 'Ninguém entrou ainda.' }}</p>
        <p v-if="semMidia" class="ch-aviso">{{ semMidia }}</p>
        <p v-if="erro" class="ch-aviso">{{ erro }}</p>
        <div class="ch-saguao-acoes">
          <UiButton label="Entrar na chamada" icon="arrowRight" variant="primary" :disabled="!chamada" @click="entrar" />
          <UiButton label="Voltar" variant="ghost" @click="router.back()" />
        </div>
        <p class="ch-dica">Sua câmera e seu microfone só começam a transmitir quando você entra.</p>
      </div>
    </section>

    <!-- Fim -->
    <section v-else-if="fase === 'fim'" class="ch-fim">
      <AppIcon name="phoneOff" class="ch-fim-ico" />
      <h1>Você saiu da chamada</h1>
      <p class="ch-sub">{{ chamada?.ativa === false ? 'Esta chamada já terminou.' : 'Pode voltar enquanto ela estiver aberta.' }}</p>
      <div class="ch-saguao-acoes">
        <UiButton v-if="chamada?.ativa !== false" label="Voltar para a chamada" icon="video" variant="primary" @click="fase = 'saguao'; pegarMidia()" />
        <UiButton label="Ir para a turma" :to="chamada ? `/turmas/${chamada.turma}` : '/turmas'" />
      </div>
    </section>

    <!-- Sala -->
    <template v-else>
      <header class="ch-topo">
        <div class="ch-titulo">
          <span class="ch-pulso" aria-hidden="true" />
          <strong>{{ chamada?.titulo }}</strong>
          <span class="ch-sub">{{ pessoas.length }} na sala</span>
        </div>
        <button type="button" class="ch-link" @click="copiarLink"><AppIcon :name="copiado ? 'check' : 'link'" /> {{ copiado ? 'Link copiado' : 'Copiar link' }}</button>
      </header>

      <p v-if="maos.length" class="ch-maos" role="status">
        <AppIcon name="flag" />
        <span>Mão levantada: <strong>{{ maos.map((m) => (m.id === eu ? 'você' : m.nome)).join(', ') }}</strong></span>
        <button v-for="m in maos.filter((x) => souProfessor || x.id === eu)" :key="m.id" type="button" @click="abaixarMao(m.id)">
          Abaixar {{ m.id === eu ? 'a minha' : `de ${m.nome.split(' ')[0]}` }}
        </button>
      </p>

      <main class="ch-palco" :data-destaque="destaque !== null || undefined" :data-n="Math.min(pessoas.length || 1, 9)">
        <figure v-if="destaque !== null" class="ch-tile ch-tile--destaque">
          <video :ref="ligar(streamDe(destaque), true)" autoplay playsinline muted class="ch-video ch-video--tela" />
          <figcaption class="ch-nome"><AppIcon name="screen" /> Tela de {{ destaque === eu ? 'você' : nomeDe(destaque) }}</figcaption>
        </figure>
        <div class="ch-grade">
          <figure v-if="euPessoa || local" class="ch-tile" :data-mao="mao || undefined">
            <video v-if="!tela && camLigada && !semCamera" :ref="ligar(local, true)" autoplay playsinline muted class="ch-video ch-espelho" />
            <div v-else class="ch-sem-video"><UserAvatar :name="auth.user?.name || 'Você'" :foto="auth.user?.foto" size="lg" /></div>
            <figcaption class="ch-nome">
              <AppIcon v-if="!micLigado" name="micOff" class="ch-mudo" />
              Você<template v-if="souProfessor"> · professor</template>
            </figcaption>
            <span v-if="mao" class="ch-mao" aria-label="Mão levantada"><AppIcon name="flag" /></span>
          </figure>
          <figure v-for="p in outros" :key="p.id" class="ch-tile" :data-mao="p.mao || undefined">
            <video v-show="temVideo(p.id) && destaque !== p.id" :ref="ligar(remotos.get(p.id))" autoplay playsinline class="ch-video" />
            <div v-if="!temVideo(p.id) || destaque === p.id" class="ch-sem-video"><UserAvatar :name="p.nome" :foto="p.foto" size="lg" /></div>
            <figcaption class="ch-nome">
              <AppIcon v-if="!p.microfone" name="micOff" class="ch-mudo" />
              {{ p.nome }}<template v-if="p.professor"> · professor</template>
            </figcaption>
            <span v-if="p.mao" class="ch-mao" aria-label="Mão levantada"><AppIcon name="flag" /></span>
            <span v-if="!remotos.get(p.id)" class="ch-conectando">Conectando…</span>
          </figure>
        </div>
      </main>

      <aside v-if="painel" class="ch-painel" :aria-label="painel === 'chat' ? 'Chat da chamada' : 'Pessoas na chamada'">
        <header class="ch-painel-topo">
          <strong>{{ painel === 'chat' ? 'Chat' : `Pessoas · ${pessoas.length}` }}</strong>
          <UiButton label="Fechar painel" icon="x" icon-only variant="ghost" size="sm" @click="painel = null" />
        </header>
        <ChatLista
          v-if="painel === 'chat'" :mensagens="mensagens" :eu="eu" :enviando="enviandoMsg" compacto
          placeholder="Mensagem para todos na chamada" @enviar="enviarMsg" @apagar="() => {}"
        >
          <template #vazio><p class="ch-vazio">As mensagens aparecem aqui e somem quando a chamada termina.</p></template>
        </ChatLista>
        <ul v-else role="list" class="ch-pessoas">
          <li v-for="p in pessoas" :key="p.id">
            <UserAvatar :name="p.nome" :foto="p.foto" size="sm" />
            <span class="ch-pessoa-nome">{{ p.id === eu ? `${p.nome} (você)` : p.nome }}<small v-if="p.professor">Professor</small></span>
            <AppIcon v-if="p.mao" name="flag" class="ch-ico-mao" />
            <AppIcon :name="p.microfone ? 'mic' : 'micOff'" class="ch-ico" />
            <AppIcon :name="p.camera ? 'video' : 'videoOff'" class="ch-ico" />
          </li>
        </ul>
      </aside>

      <nav class="ch-controles" aria-label="Controles da chamada">
        <button type="button" class="ch-botao" :data-desligado="!micLigado || undefined" :aria-pressed="micLigado" :title="micLigado ? 'Desligar microfone' : 'Ligar microfone'" @click="alternarMic">
          <AppIcon :name="micLigado ? 'mic' : 'micOff'" /><span class="ch-botao-txt">{{ micLigado ? 'Mudo' : 'Falar' }}</span>
        </button>
        <button type="button" class="ch-botao" :data-desligado="!camLigada || undefined" :aria-pressed="camLigada" :title="camLigada ? 'Desligar câmera' : 'Ligar câmera'" @click="alternarCam">
          <AppIcon :name="camLigada ? 'video' : 'videoOff'" /><span class="ch-botao-txt">Câmera</span>
        </button>
        <button type="button" class="ch-botao" :data-ativo="!!tela || undefined" :aria-pressed="!!tela" title="Compartilhar a tela" @click="alternarTela">
          <AppIcon name="screen" /><span class="ch-botao-txt">{{ tela ? 'Parar' : 'Tela' }}</span>
        </button>
        <button type="button" class="ch-botao" :data-ativo="mao || undefined" :aria-pressed="mao" title="Levantar a mão" @click="mao = !mao">
          <AppIcon name="flag" /><span class="ch-botao-txt">{{ mao ? 'Abaixar' : 'Mão' }}</span>
        </button>
        <span class="ch-sep" aria-hidden="true" />
        <button type="button" class="ch-botao" :data-ativo="painel === 'chat' || undefined" title="Chat" @click="abrirPainel('chat')">
          <AppIcon name="chat" /><span class="ch-botao-txt">Chat</span>
          <span v-if="novasNoChat" class="ch-contador">{{ novasNoChat }}</span>
        </button>
        <button type="button" class="ch-botao" :data-ativo="painel === 'pessoas' || undefined" title="Pessoas" @click="abrirPainel('pessoas')">
          <AppIcon name="users" /><span class="ch-botao-txt">{{ pessoas.length }}</span>
        </button>
        <span class="ch-sep" aria-hidden="true" />
        <button type="button" class="ch-botao ch-sair" title="Sair da chamada" @click="sair">
          <AppIcon name="phoneOff" /><span class="ch-botao-txt">Sair</span>
        </button>
        <button v-if="souProfessor" type="button" class="ch-botao ch-encerrar" title="Encerrar para todos" @click="encerrar">
          <AppIcon name="x" /><span class="ch-botao-txt">Encerrar</span>
        </button>
      </nav>
      <p v-if="erro" class="ch-erro" role="alert">{{ erro }}</p>
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .ch {
    --ch-bg: oklch(16% 0.008 260); --ch-tile: oklch(22% 0.01 260); --ch-txt: oklch(96% 0.005 260); --ch-mute: oklch(72% 0.01 260);
    position: relative; display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; grid-template-columns: minmax(0, 1fr);
    block-size: 100dvh; background: var(--ch-bg); color: var(--ch-txt); overflow: hidden;
  }
  .ch[data-painel] { grid-template-columns: minmax(0, 1fr) 22rem; }
  .ch[data-painel] > :not(.ch-painel) { grid-column: 1; }
  @media (max-width: 52rem) { .ch[data-painel] { grid-template-columns: minmax(0, 1fr); } }

  /* Saguão e fim */
  .ch-saguao, .ch-fim { grid-row: 1 / -1; display: grid; place-content: center; gap: var(--space-8); padding: var(--space-6); }
  @media (min-width: 56rem) { .ch-saguao { grid-template-columns: minmax(0, 36rem) minmax(0, 22rem); align-items: center; } }
  .ch-previa { position: relative; aspect-ratio: 16 / 10; border-radius: var(--radius-md); overflow: hidden; background: var(--ch-tile); }
  .ch-previa video { inline-size: 100%; block-size: 100%; object-fit: cover; }
  .ch-previa-botoes { position: absolute; inset: auto 0 var(--space-4); display: flex; justify-content: center; gap: var(--space-3); }
  .ch-saguao-texto { display: grid; gap: var(--space-3); }
  .ch-saguao-texto h1, .ch-fim h1 { margin: 0; font: 700 clamp(1.8rem, 1.2rem + 2vw, 2.6rem) / 1.05 var(--font-display); letter-spacing: -0.03em; }
  .ch-rotulo { margin: 0; color: var(--ch-mute); font: 600 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.1em; }
  .ch-sub { margin: 0; color: var(--ch-mute); font-size: var(--text-sm); }
  .ch-aviso { margin: 0; padding: var(--space-3); border-radius: var(--radius-sm); background: oklch(35% 0.08 30 / 0.4); font-size: var(--text-sm); }
  .ch-dica { margin: 0; color: var(--ch-mute); font-size: var(--text-xs); }
  .ch-saguao-acoes { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-block-start: var(--space-2); }
  .ch-fim { justify-items: center; text-align: center; gap: var(--space-3); }
  .ch-fim-ico { inline-size: 2.5rem; block-size: 2.5rem; color: var(--ch-mute); }

  /* Sala */
  .ch-topo { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding: var(--space-3) var(--space-4); }
  .ch-titulo { display: flex; align-items: center; gap: var(--space-3); min-inline-size: 0; }
  .ch-titulo strong { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ch-pulso { flex: none; inline-size: 0.55rem; aspect-ratio: 1; border-radius: 50%; background: oklch(64% 0.2 25); }
  @media (prefers-reduced-motion: no-preference) { .ch-pulso { animation: ch-pulso 1.5s ease-in-out infinite; } @keyframes ch-pulso { 50% { opacity: 0.35; } } }
  .ch-link { display: inline-flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3); border: 1px solid oklch(100% 0 0 / 0.15); border-radius: var(--radius-sm); color: var(--ch-mute); font-size: var(--text-sm); }
  .ch-link:hover { color: var(--ch-txt); }
  .ch-maos { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-3); margin: 0 var(--space-4) var(--space-2); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); background: var(--color-accent); color: var(--color-on-accent); font-size: var(--text-sm); }
  .ch-maos button { padding: 2px var(--space-2); border: 1px solid currentColor; border-radius: var(--radius-sm); font-size: var(--text-xs); font-weight: 600; }

  .ch-palco { display: grid; gap: var(--space-2); min-block-size: 0; padding: 0 var(--space-4) var(--space-2); }
  .ch-palco[data-destaque] { grid-template-rows: minmax(0, 1fr) auto; }
  .ch-grade { --cols: 1; display: grid; gap: var(--space-2); grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); min-block-size: 0; }
  .ch-palco[data-n="2"] .ch-grade { --cols: 2; }
  .ch-palco[data-n="3"] .ch-grade, .ch-palco[data-n="4"] .ch-grade { --cols: 2; }
  .ch-palco[data-n="5"] .ch-grade, .ch-palco[data-n="6"] .ch-grade, .ch-palco[data-n="7"] .ch-grade, .ch-palco[data-n="8"] .ch-grade, .ch-palco[data-n="9"] .ch-grade { --cols: 3; }
  @media (max-width: 40rem) { .ch-grade { --cols: 2 !important; } .ch-palco[data-n="1"] .ch-grade { --cols: 1 !important; } }
  .ch-palco[data-destaque] .ch-grade { display: flex; overflow-x: auto; block-size: 7.5rem; }
  .ch-palco[data-destaque] .ch-grade .ch-tile { flex: none; inline-size: 11rem; }

  .ch-tile { position: relative; display: grid; margin: 0; min-block-size: 0; border-radius: var(--radius-md); overflow: hidden; background: var(--ch-tile); outline: 2px solid transparent; outline-offset: -2px; }
  .ch-tile[data-mao] { outline-color: var(--color-accent); }
  .ch-tile--destaque { background: oklch(10% 0.005 260); }
  .ch-video { inline-size: 100%; block-size: 100%; object-fit: cover; grid-area: 1 / 1; }
  .ch-video--tela { object-fit: contain; }
  .ch-espelho { transform: scaleX(-1); }
  .ch-sem-video { display: grid; place-items: center; grid-area: 1 / 1; min-block-size: 6rem; }
  .ch-nome {
    position: absolute; inset: auto auto var(--space-2) var(--space-2); display: inline-flex; align-items: center; gap: var(--space-1);
    max-inline-size: calc(100% - var(--space-4)); padding: 2px var(--space-2); border-radius: var(--radius-sm);
    background: oklch(10% 0 0 / 0.6); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .ch-mudo { inline-size: 0.85rem; block-size: 0.85rem; color: oklch(72% 0.17 25); }
  .ch-mao { position: absolute; inset: var(--space-2) var(--space-2) auto auto; display: grid; place-items: center; inline-size: 2rem; aspect-ratio: 1; border-radius: 50%; background: var(--color-accent); color: var(--color-on-accent); }
  @media (prefers-reduced-motion: no-preference) { .ch-mao { animation: ch-mao 0.9s var(--ease-soft, ease) both; } @keyframes ch-mao { from { translate: 0 0.5rem; opacity: 0; } } }
  .ch-conectando { position: absolute; inset: var(--space-2) auto auto var(--space-2); color: var(--ch-mute); font: 500 var(--text-xs) / 1 var(--font-mono); }

  .ch-painel {
    grid-column: 2; grid-row: 1 / -1; display: grid; grid-template-rows: auto minmax(0, 1fr); min-block-size: 0;
    background: var(--color-surface); color: var(--color-text); border-inline-start: var(--line);
  }
  @media (max-width: 52rem) { .ch-painel { position: absolute; inset: 0 0 4.1rem; z-index: 2; grid-column: 1; } }
  .ch-painel-topo { display: flex; align-items: center; justify-content: space-between; padding: var(--space-3) var(--space-4); border-block-end: var(--line); }
  .ch-vazio { margin: auto; padding: var(--space-6); color: var(--color-text-muted); font-size: var(--text-sm); text-align: center; }
  .ch-pessoas { display: grid; align-content: start; gap: var(--space-1); margin: 0; padding: var(--space-3); overflow-y: auto; }
  .ch-pessoas li { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-2); border-radius: var(--radius-sm); }
  .ch-pessoa-nome { flex: 1; display: grid; min-inline-size: 0; font-size: var(--text-sm); }
  .ch-pessoa-nome small { color: var(--color-accent-text); font: 500 0.65rem / 1.2 var(--font-mono); text-transform: uppercase; }
  .ch-ico { inline-size: 1rem; block-size: 1rem; color: var(--color-text-muted); }
  .ch-ico-mao { color: var(--color-accent-text); }

  .ch-controles { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-4) max(var(--space-3), env(safe-area-inset-bottom)); }
  .ch-botao {
    position: relative; display: inline-grid; justify-items: center; gap: 2px; min-inline-size: 3.5rem; padding: var(--space-2) var(--space-2) var(--space-1);
    border-radius: var(--radius-sm); background: oklch(100% 0 0 / 0.08); color: var(--ch-txt);
    transition: background-color var(--dur-fast, 0.2s);
  }
  .ch-botao :deep(svg) { inline-size: 1.25rem; block-size: 1.25rem; }
  .ch-botao-txt { font: 500 0.65rem / 1.2 var(--font-mono); color: var(--ch-mute); }
  @media (hover: hover) { .ch-botao:hover { background: oklch(100% 0 0 / 0.16); } }
  .ch-botao[data-desligado] { background: oklch(58% 0.2 25); }
  .ch-botao[data-desligado] .ch-botao-txt { color: inherit; }
  .ch-botao[data-ativo] { background: var(--color-accent); color: var(--color-on-accent); }
  .ch-botao[data-ativo] .ch-botao-txt { color: inherit; }
  .ch-previa .ch-botao { min-inline-size: 3rem; padding: var(--space-3); border-radius: 50%; background: oklch(10% 0 0 / 0.55); }
  .ch-previa .ch-botao[data-desligado] { background: oklch(58% 0.2 25); }
  .ch-sair { background: oklch(58% 0.2 25); }
  .ch-sair .ch-botao-txt { color: inherit; }
  @media (hover: hover) { .ch-sair:hover { background: oklch(52% 0.2 25); } }
  .ch-encerrar { background: transparent; border: 1px solid oklch(58% 0.2 25 / 0.6); }
  .ch-sep { inline-size: 1px; block-size: 2rem; background: oklch(100% 0 0 / 0.12); }
  @media (max-width: 34rem) {
    .ch-controles { flex-wrap: nowrap; gap: 6px; padding-inline: var(--space-2); }
    .ch-sep { display: none; }
    .ch-botao { min-inline-size: 2.6rem; padding: var(--space-2) 0; }
    .ch-botao-txt { display: none; }
  }
  .ch-contador { position: absolute; inset: -4px -4px auto auto; min-inline-size: 1.05rem; block-size: 1.05rem; padding: 0 3px; border-radius: 99px; background: var(--color-accent); color: var(--color-on-accent); font: 600 0.6rem / 1.05rem var(--font-mono); }
  .ch-erro { position: absolute; inset: auto 50% 5.5rem auto; translate: 50% 0; margin: 0; padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); background: oklch(40% 0.1 25); font-size: var(--text-xs); }
}
</style>
