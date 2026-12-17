<script setup lang="ts">
/**
 * Conversa no estilo dos apps de mensagem: balões com ponta, hora e "visto" dentro do balão,
 * fotos, áudios gravados no navegador, links clicáveis com prévia, respostas e reações.
 * Serve para o grupo da turma (completo) e para o chat da videochamada (compacto: só texto).
 * Quem usa cuida de buscar e enviar; aqui só mostra e avisa o que a pessoa fez.
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import AudioMensagem from './AudioMensagem.vue'
import { REACOES, type MensagemGrupo } from '@/api/sala'
import { clock } from '@/composables/format'
import { useToast } from '@/composables/useToast'

const props = withDefaults(defineProps<{
  mensagens: MensagemGrupo[]
  eu: number | undefined
  podeApagarTudo?: boolean
  compacto?: boolean
  /** Fotos, áudio, arquivos e reações (o grupo da turma). */
  completo?: boolean
  placeholder?: string
  enviando?: boolean
  temMais?: boolean
}>(), { placeholder: 'Mensagem' })
const emit = defineEmits<{
  enviar: [texto: string, respondeA: number | null]
  anexo: [arquivo: Blob, nome: string, extra: { texto?: string; duracao?: number; responde_a?: number | null }]
  reagir: [id: number, emoji: string]
  apagar: [id: number]
  mais: []
}>()
const toast = useToast()

const texto = ref('')
const respondendo = ref<MensagemGrupo | null>(null)
const lista = ref<HTMLElement | null>(null)
const campo = ref<HTMLTextAreaElement | null>(null)
const porId = computed(() => new Map(props.mensagens.map((m) => [m.id, m])))

/* ---------- Agrupamento e datas ---------- */
const diaFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
function rotuloDia(iso: string) {
  const d = new Date(iso)
  if (d.toDateString() === new Date().toDateString()) return 'Hoje'
  if (d.toDateString() === new Date(Date.now() - 86_400_000).toDateString()) return 'Ontem'
  return diaFmt.format(d)
}
const itens = computed(() => props.mensagens.map((m, i) => {
  const ant = props.mensagens[i - 1]
  const prox = props.mensagens[i + 1]
  const novoDia = !ant || new Date(ant.criado_em).toDateString() !== new Date(m.criado_em).toDateString()
  const perto = (a?: MensagemGrupo, b?: MensagemGrupo) => !!a && !!b && a.autor === b.autor && Math.abs(+new Date(b.criado_em) - +new Date(a.criado_em)) < 5 * 60_000
  const junto = !novoDia && perto(ant, m)
  const ultimoDoGrupo = !perto(m, prox) || (!!prox && new Date(prox.criado_em).toDateString() !== new Date(m.criado_em).toDateString())
  return { m, novoDia, junto, ultimoDoGrupo, meu: m.autor === props.eu }
}))

/* ---------- Links: texto vira partes clicáveis; o primeiro link ganha um cartão ---------- */
const URL_RE = /(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])/gi
function partes(t: string) {
  const out: { t: string; href?: string }[] = []
  let ultimo = 0
  for (const m of t.matchAll(URL_RE)) {
    if (m.index! > ultimo) out.push({ t: t.slice(ultimo, m.index) })
    out.push({ t: m[0], href: m[0] })
    ultimo = m.index! + m[0].length
  }
  if (ultimo < t.length) out.push({ t: t.slice(ultimo) })
  return out
}
function primeiroLink(t: string) {
  const m = t.match(URL_RE)?.[0]
  if (!m) return null
  try {
    const u = new URL(m)
    const video = /(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(u.hostname)
    return { href: m, dominio: u.hostname.replace(/^www\./, ''), caminho: decodeURIComponent(u.pathname + u.search).slice(0, 60), video }
  } catch {
    return null
  }
}
const soEmoji = (t: string) => t.length <= 8 && /^\p{Extended_Pictographic}(\p{Extended_Pictographic}|\uFE0F|\u200D|\s)*$/u.test(t.trim())

/* ---------- Envio de texto ---------- */
function enviar() {
  const t = texto.value.trim()
  if (!t || props.enviando) return
  emit('enviar', t, respondendo.value?.id ?? null)
  texto.value = ''
  respondendo.value = null
}
function tecla(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() }
  if (e.key === 'Escape') respondendo.value = null
}
function responder(m: MensagemGrupo) {
  respondendo.value = m
  void nextTick(() => campo.value?.focus())
}
function resumo(m: MensagemGrupo) {
  if (m.apagada) return 'Mensagem apagada'
  if (m.texto) return m.texto
  return m.anexo?.tipo === 'imagem' ? '📷 Foto' : m.anexo?.tipo === 'audio' ? '🎤 Áudio' : `📎 ${m.anexo?.nome ?? 'Arquivo'}`
}
function irPara(id: number) {
  const el = lista.value?.querySelector<HTMLElement>(`[data-id="${id}"]`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.dataset.piscando = ''
  window.setTimeout(() => delete el.dataset.piscando, 1400)
}

/* ---------- Anexos: clipe, colar e arrastar ---------- */
const seletor = ref<HTMLInputElement | null>(null)
const previa = ref<{ arquivo: File; url: string | null } | null>(null)
const legenda = ref('')
const LIMITE = 15 * 1024 * 1024
function escolher(arquivo?: File | null) {
  if (!arquivo) return
  if (arquivo.size > LIMITE) { toast.show('O arquivo pode ter no máximo 15 MB.', 'error'); return }
  previa.value = { arquivo, url: arquivo.type.startsWith('image/') ? URL.createObjectURL(arquivo) : null }
  legenda.value = texto.value.trim()
}
function fecharPrevia() {
  if (previa.value?.url) URL.revokeObjectURL(previa.value.url)
  previa.value = null
  legenda.value = ''
}
function mandarPrevia() {
  if (!previa.value) return
  emit('anexo', previa.value.arquivo, previa.value.arquivo.name, { texto: legenda.value.trim() || undefined, responde_a: respondendo.value?.id ?? null })
  if (legenda.value.trim() === texto.value.trim()) texto.value = ''
  respondendo.value = null
  fecharPrevia()
}
function colar(e: ClipboardEvent) {
  if (!props.completo) return
  const f = [...(e.clipboardData?.files ?? [])][0]
  if (f) { e.preventDefault(); escolher(f) }
}
const arrastando = ref(false)
function soltar(e: DragEvent) {
  arrastando.value = false
  if (props.completo) escolher(e.dataTransfer?.files?.[0])
}

/* ---------- Áudio gravado no navegador ---------- */
const gravando = ref(false)
const segundos = ref(0)
let gravador: MediaRecorder | null = null
let pedacos: Blob[] = []
let relogio: number | undefined
let inicio = 0
let cancelar = false
async function gravar() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    toast.show('Este navegador não grava áudio.', 'error')
    return
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const tipo = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
    gravador = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined)
    pedacos = []
    cancelar = false
    gravador.ondataavailable = (e) => { if (e.data.size) pedacos.push(e.data) }
    gravador.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      const duracao = (Date.now() - inicio) / 1000
      if (cancelar || duracao < 0.6) return
      const mime = gravador?.mimeType || 'audio/webm'
      const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm'
      emit('anexo', new Blob(pedacos, { type: mime }), `audio-${Date.now()}.${ext}`, { duracao, responde_a: respondendo.value?.id ?? null })
      respondendo.value = null
    }
    inicio = Date.now()
    segundos.value = 0
    gravador.start()
    gravando.value = true
    relogio = window.setInterval(() => {
      segundos.value = Math.floor((Date.now() - inicio) / 1000)
      if (segundos.value >= 300) pararGravacao(false)
    }, 250)
  } catch {
    toast.show('Libere o microfone no navegador para gravar um áudio.', 'error')
  }
}
function pararGravacao(descartar: boolean) {
  cancelar = descartar
  window.clearInterval(relogio)
  gravando.value = false
  if (gravador?.state === 'recording') gravador.stop()
}
onBeforeUnmount(() => { if (gravando.value) pararGravacao(true); fecharPrevia() })
const tempoGravacao = computed(() => `${Math.floor(segundos.value / 60)}:${String(segundos.value % 60).padStart(2, '0')}`)

/* ---------- Reações ---------- */
const reagindo = ref<number | null>(null)
function reagir(id: number, emoji: string) {
  reagindo.value = null
  emit('reagir', id, emoji)
}
const reacoesDe = (m: MensagemGrupo) => Object.entries(m.reacoes ?? {}).filter(([, v]) => v.length)

/* ---------- Foto ampliada ---------- */
const ampliada = ref<MensagemGrupo | null>(null)

/* ---------- Rolagem: fica no fim quando chega algo; botão para descer quando a pessoa subiu ---------- */
const longeDoFim = ref(false)
const novasAbaixo = ref(0)
const pertoDoFim = () => {
  const el = lista.value
  return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 140
}
function aoRolar() {
  longeDoFim.value = !pertoDoFim()
  if (!longeDoFim.value) novasAbaixo.value = 0
}
function descer() {
  lista.value?.scrollTo({ top: lista.value.scrollHeight, behavior: 'smooth' })
  novasAbaixo.value = 0
}
watch(() => props.mensagens.at(-1)?.id, async (novo, velho) => {
  const ultima = props.mensagens.at(-1)
  const rolar = velho === undefined || pertoDoFim() || ultima?.autor === props.eu
  await nextTick()
  if (rolar && lista.value) lista.value.scrollTop = lista.value.scrollHeight
  else if (novo !== velho) novasAbaixo.value++
}, { flush: 'pre' })
const tamanho = (b: number) => (b > 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
</script>

<template>
  <div
    class="chat" :data-compacto="compacto || undefined" :data-arrastando="arrastando || undefined"
    @dragover.prevent="completo && (arrastando = true)" @dragleave.self="arrastando = false" @drop.prevent="soltar"
  >
    <div ref="lista" class="chat-lista" role="log" aria-live="polite" aria-label="Mensagens" data-lenis-prevent @scroll.passive="aoRolar">
      <button v-if="temMais" type="button" class="chat-mais" @click="emit('mais')">Ver mensagens anteriores</button>
      <slot v-if="!mensagens.length" name="vazio" />
      <template v-for="it in itens" :key="it.m.id">
        <p v-if="it.novoDia" class="chat-dia"><span>{{ rotuloDia(it.m.criado_em) }}</span></p>
        <div
          class="msg" :data-id="it.m.id" :data-meu="it.meu || undefined" :data-junto="it.junto || undefined"
          :data-cauda="!it.junto || undefined" :data-apagada="it.m.apagada || undefined"
          :data-emoji="(!it.m.anexo && soEmoji(it.m.texto)) || undefined" :data-reacoes="reacoesDe(it.m).length || undefined"
        >
          <UserAvatar v-if="!it.meu && it.ultimoDoGrupo" :name="it.m.autor_nome" :foto="it.m.autor_foto" size="sm" class="msg-foto" />
          <span v-else-if="!it.meu" class="msg-foto" aria-hidden="true" />

          <div class="msg-balao" :data-midia="it.m.anexo?.tipo === 'imagem' || undefined">
            <p v-if="!it.junto && !it.meu" class="msg-autor">{{ it.m.autor_nome }}</p>
            <button v-if="it.m.responde_a && porId.get(it.m.responde_a)" type="button" class="msg-cita" @click="irPara(it.m.responde_a)">
              <strong>{{ porId.get(it.m.responde_a)!.autor === eu ? 'Você' : porId.get(it.m.responde_a)!.autor_nome }}</strong>
              <span>{{ resumo(porId.get(it.m.responde_a)!) }}</span>
            </button>

            <template v-if="it.m.apagada">
              <p class="msg-texto msg-apagada"><AppIcon name="ban" /> Mensagem apagada</p>
            </template>
            <template v-else>
              <button v-if="it.m.anexo?.tipo === 'imagem'" type="button" class="msg-foto-grande" :aria-label="`Abrir foto de ${it.m.autor_nome}`" @click="ampliada = it.m">
                <img :src="it.m.anexo.url" :alt="it.m.texto || `Foto enviada por ${it.m.autor_nome}`" loading="lazy" />
              </button>
              <AudioMensagem v-else-if="it.m.anexo?.tipo === 'audio'" :src="it.m.anexo.url" :duracao="it.m.anexo.duracao" :semente="it.m.id" />
              <a v-else-if="it.m.anexo" :href="it.m.anexo.url" target="_blank" rel="noopener" class="msg-arquivo" download>
                <span class="msg-arquivo-ico"><AppIcon name="fileText" /></span>
                <span class="msg-arquivo-txt"><strong>{{ it.m.anexo.nome }}</strong><small>{{ tamanho(it.m.anexo.tamanho) }} · baixar</small></span>
              </a>

              <a v-if="!it.m.anexo && primeiroLink(it.m.texto)" :href="primeiroLink(it.m.texto)!.href" target="_blank" rel="noopener noreferrer" class="msg-link">
                <img :src="`https://www.google.com/s2/favicons?sz=64&domain=${primeiroLink(it.m.texto)!.dominio}`" alt="" width="28" height="28" loading="lazy" />
                <span><strong>{{ primeiroLink(it.m.texto)!.video ? 'Vídeo no YouTube' : primeiroLink(it.m.texto)!.dominio }}</strong><small>{{ primeiroLink(it.m.texto)!.caminho }}</small></span>
              </a>

              <p v-if="it.m.texto" class="msg-texto"><template v-for="(pt, i) in partes(it.m.texto)" :key="i"><a v-if="pt.href" :href="pt.href" target="_blank" rel="noopener noreferrer">{{ pt.t }}</a><template v-else>{{ pt.t }}</template></template></p>
            </template>

            <span class="msg-meta">
              <time :datetime="it.m.criado_em">{{ clock(it.m.criado_em) }}</time>
              <AppIcon v-if="it.meu && !it.m.apagada" name="checkAll" class="msg-visto" />
            </span>

            <div v-if="reacoesDe(it.m).length" class="msg-reacoes">
              <button
                v-for="[emoji, quem] in reacoesDe(it.m)" :key="emoji" type="button" :data-minha="(eu && quem.includes(eu)) || undefined"
                :aria-label="`${emoji} ${quem.length}`" @click="reagir(it.m.id, emoji)"
              >{{ emoji }}<span v-if="quem.length > 1">{{ quem.length }}</span></button>
            </div>
          </div>

          <div v-if="!it.m.apagada" class="msg-acoes">
            <div v-if="completo" class="msg-reagir">
              <button type="button" aria-label="Reagir" title="Reagir" :aria-expanded="reagindo === it.m.id" @click="reagindo = reagindo === it.m.id ? null : it.m.id"><AppIcon name="smile" /></button>
              <div v-if="reagindo === it.m.id" class="msg-paleta" role="menu" aria-label="Reações">
                <button v-for="e in REACOES" :key="e" type="button" role="menuitem" :aria-label="`Reagir com ${e}`" @click="reagir(it.m.id, e)">{{ e }}</button>
              </div>
            </div>
            <button type="button" :aria-label="`Responder ${it.m.autor_nome}`" title="Responder" @click="responder(it.m)"><AppIcon name="undo" /></button>
            <button v-if="it.meu || podeApagarTudo" type="button" aria-label="Apagar mensagem" title="Apagar" @click="emit('apagar', it.m.id)"><AppIcon name="trash" /></button>
          </div>
        </div>
      </template>
    </div>

    <Transition name="sobe">
      <button v-if="longeDoFim" type="button" class="chat-descer" aria-label="Ir para as mensagens mais novas" @click="descer">
        <AppIcon name="chevronDown" />
        <span v-if="novasAbaixo" class="chat-descer-n">{{ novasAbaixo }}</span>
      </button>
    </Transition>

    <form class="chat-envio" @submit.prevent="enviar">
      <div v-if="respondendo" class="chat-resp">
        <span><strong>{{ respondendo.autor === eu ? 'Você' : respondendo.autor_nome }}</strong>{{ resumo(respondendo) }}</span>
        <button type="button" aria-label="Cancelar resposta" @click="respondendo = null"><AppIcon name="x" /></button>
      </div>

      <div v-if="gravando" class="chat-linha chat-gravando" role="status">
        <button type="button" class="chat-btn" aria-label="Descartar áudio" title="Descartar" @click="pararGravacao(true)"><AppIcon name="trash" /></button>
        <span class="grav-ponto" aria-hidden="true" />
        <span class="grav-tempo num">{{ tempoGravacao }}</span>
        <span class="grav-txt">Gravando áudio…</span>
        <button type="button" class="chat-enviar" aria-label="Enviar áudio" @click="pararGravacao(false)"><AppIcon name="send" /></button>
      </div>
      <div v-else class="chat-linha">
        <div class="chat-caixa">
          <button v-if="completo" type="button" class="chat-btn" aria-label="Anexar foto ou arquivo" title="Foto ou arquivo" @click="seletor?.click()"><AppIcon name="paperclip" /></button>
          <textarea
            ref="campo" v-model="texto" rows="1" class="chat-campo" :placeholder="placeholder" aria-label="Mensagem" maxlength="4000"
            @keydown="tecla" @paste="colar"
          />
          <button v-if="completo" type="button" class="chat-btn" aria-label="Tirar ou escolher foto" title="Foto" @click="seletor?.click()"><AppIcon name="camera" /></button>
        </div>
        <button v-if="texto.trim() || !completo" type="submit" class="chat-enviar" :disabled="!texto.trim() || enviando" aria-label="Enviar"><AppIcon name="send" /></button>
        <button v-else type="button" class="chat-enviar" aria-label="Gravar áudio" title="Gravar áudio" @click="gravar"><AppIcon name="mic" /></button>
        <input ref="seletor" type="file" class="visually-hidden" tabindex="-1" aria-hidden="true" @change="escolher(($event.target as HTMLInputElement).files?.[0]); ($event.target as HTMLInputElement).value = ''" />
      </div>
    </form>

    <!-- Antes de mandar a foto ou o arquivo: prévia com legenda -->
    <div v-if="previa" class="chat-previa" role="dialog" aria-modal="true" aria-label="Enviar anexo">
      <header><button type="button" class="chat-btn" aria-label="Cancelar" @click="fecharPrevia"><AppIcon name="x" /></button><strong>{{ previa.url ? 'Enviar foto' : 'Enviar arquivo' }}</strong></header>
      <div class="chat-previa-corpo">
        <img v-if="previa.url" :src="previa.url" alt="Prévia da foto" />
        <p v-else class="chat-previa-arq"><AppIcon name="fileText" /><strong>{{ previa.arquivo.name }}</strong><small>{{ tamanho(previa.arquivo.size) }}</small></p>
      </div>
      <form class="chat-linha chat-previa-pe" @submit.prevent="mandarPrevia">
        <div class="chat-caixa"><input v-model="legenda" class="chat-campo" placeholder="Adicionar uma legenda" aria-label="Legenda" maxlength="4000" /></div>
        <button type="submit" class="chat-enviar" :disabled="enviando" aria-label="Enviar"><AppIcon name="send" /></button>
      </form>
    </div>

    <p v-if="arrastando" class="chat-solte" aria-hidden="true"><AppIcon name="upload" /> Solte para enviar</p>

    <!-- Foto em tela cheia -->
    <Teleport to="body">
      <div v-if="ampliada?.anexo" class="foto-tela" role="dialog" aria-modal="true" :aria-label="`Foto de ${ampliada.autor_nome}`" @click.self="ampliada = null" @keydown.esc="ampliada = null">
        <header>
          <span><strong>{{ ampliada.autor_nome }}</strong><small>{{ rotuloDia(ampliada.criado_em) }}, {{ clock(ampliada.criado_em) }}</small></span>
          <a :href="ampliada.anexo.url" download target="_blank" rel="noopener" class="chat-btn" aria-label="Baixar foto"><AppIcon name="download" /></a>
          <button type="button" class="chat-btn" aria-label="Fechar" autofocus @click="ampliada = null"><AppIcon name="x" /></button>
        </header>
        <img :src="ampliada.anexo.url" :alt="ampliada.texto || 'Foto'" />
        <p v-if="ampliada.texto">{{ ampliada.texto }}</p>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
@layer components {
  .chat {
    --balao: var(--color-surface);
    --balao-meu: color-mix(in oklch, var(--color-accent) 30%, var(--color-surface));
    position: relative; display: grid; grid-template-rows: minmax(0, 1fr) auto; min-block-size: 0; block-size: 100%;
    /* Fundo com pontinhos bem discretos, como papel de parede de conversa */
    background:
      radial-gradient(circle at 1px 1px, color-mix(in oklch, var(--color-text) 7%, transparent) 1px, transparent 0) 0 0 / 22px 22px,
      var(--color-bg);
  }
  [data-theme="light"] .chat { --balao: oklch(100% 0 0); --balao-meu: color-mix(in oklch, var(--color-accent) 16%, white); }
  .chat-lista { display: flex; flex-direction: column; min-block-size: 0; overflow-y: auto; padding: var(--space-4) clamp(var(--space-3), 3vw, var(--space-8)); overscroll-behavior: contain; scrollbar-width: thin; }
  .chat-mais { align-self: center; margin-block-end: var(--space-3); padding: var(--space-2) var(--space-4); border-radius: var(--radius-full); background: var(--color-surface); font-size: var(--text-xs); font-weight: 600; color: var(--color-text-muted); }
  .chat-dia { position: sticky; inset-block-start: 0; z-index: 2; align-self: center; margin: var(--space-4) 0 var(--space-2); }
  .chat-dia span { display: block; padding: 0.3rem 0.8rem; border-radius: var(--radius-sm); background: var(--color-surface); color: var(--color-text-muted); font-size: var(--text-xs); font-weight: 600; box-shadow: 0 1px 2px oklch(0% 0 0 / 0.2); }
  .chat-dia span::first-letter { text-transform: uppercase; }

  /* Mensagem */
  .msg { position: relative; display: flex; align-items: flex-end; gap: var(--space-2); max-inline-size: min(34rem, 86%); margin-block-start: var(--space-2); }
  .msg[data-junto] { margin-block-start: 2px; }
  .msg[data-reacoes] { margin-block-end: 0.9rem; }
  .msg[data-meu] { align-self: flex-end; flex-direction: row-reverse; }
  .msg-foto { flex: none; inline-size: 2rem; }
  .msg-balao {
    position: relative; display: grid; gap: 3px; min-inline-size: 5.5rem; padding: 0.45rem 0.65rem 0.35rem;
    border-radius: 0.6rem; background: var(--balao); color: var(--color-text); box-shadow: 0 1px 1px oklch(0% 0 0 / 0.18);
  }
  .msg[data-meu] .msg-balao { background: var(--balao-meu); }
  /* Ponta do balão na primeira mensagem de cada sequência */
  .msg[data-cauda] .msg-balao { border-start-start-radius: 0; }
  .msg[data-cauda][data-meu] .msg-balao { border-start-start-radius: 0.6rem; border-start-end-radius: 0; }
  .msg[data-cauda] .msg-balao::before {
    content: ""; position: absolute; inset-block-start: 0; inset-inline-start: -7px; inline-size: 8px; block-size: 13px;
    background: inherit; clip-path: polygon(0 0, 100% 0, 100% 100%);
  }
  .msg[data-cauda][data-meu] .msg-balao::before { inset-inline: auto -7px; clip-path: polygon(0 0, 100% 0, 0 100%); }
  .msg[data-piscando] .msg-balao { animation: piscar 1.2s var(--ease-soft); }
  @keyframes piscar { 30% { box-shadow: 0 0 0 3px var(--color-accent); } }
  .msg-autor { font-size: var(--text-xs); font-weight: 700; color: oklch(72% 0.14 calc(var(--h, 280))); color: var(--color-accent-text); }
  .msg-texto { margin: 0; padding-inline-end: 3.2rem; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.4; }
  .msg[data-meu] .msg-texto { padding-inline-end: 4.2rem; }
  .msg-texto a { color: var(--color-accent-text); text-decoration: underline; text-underline-offset: 2px; }
  .msg-apagada { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font-style: italic; }
  .msg-apagada :deep(svg) { inline-size: 0.9rem; }
  .msg[data-emoji] .msg-balao { background: none; box-shadow: none; }
  .msg[data-emoji] .msg-balao::before { display: none; }
  .msg[data-emoji] .msg-texto { font-size: 2.6rem; line-height: 1.1; padding-inline-end: 0; }
  .msg-meta { position: absolute; inset: auto 0.55rem 0.3rem auto; display: inline-flex; align-items: center; gap: 3px; color: var(--color-text-muted); font: 500 0.66rem / 1 var(--font-mono); }
  .msg-visto { inline-size: 0.95rem; color: var(--color-accent-text); }
  .msg-balao[data-midia] { padding: 3px; }
  .msg-balao[data-midia] .msg-autor, .msg-balao[data-midia] .msg-texto, .msg-balao[data-midia] .msg-cita { margin-inline: 0.4rem; }
  .msg-balao[data-midia] .msg-texto { margin-block-end: 0.3rem; }
  .msg-balao[data-midia]:not(:has(.msg-texto)) .msg-meta { padding: 0.2rem 0.4rem; border-radius: var(--radius-full); background: oklch(0% 0 0 / 0.5); color: white; }
  .msg-balao[data-midia]:not(:has(.msg-texto)) .msg-visto { color: white; }

  .msg-foto-grande { display: block; overflow: hidden; border-radius: 0.45rem; cursor: zoom-in; }
  .msg-foto-grande img { display: block; inline-size: min(19rem, 62vw); max-block-size: 22rem; object-fit: cover; transition: scale 0.4s var(--ease-soft); }
  @media (hover: hover) { .msg-foto-grande:hover img { scale: 1.03; } }
  .msg-arquivo { display: flex; align-items: center; gap: var(--space-3); min-inline-size: 14rem; margin-block-end: 1rem; padding: var(--space-2); border-radius: var(--radius-sm); background: color-mix(in oklch, var(--color-text) 6%, transparent); color: inherit; text-decoration: none; }
  .msg-arquivo-ico { display: grid; place-items: center; inline-size: 2.4rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-accent); color: var(--color-on-accent); }
  .msg-arquivo-txt { display: grid; min-inline-size: 0; }
  .msg-arquivo-txt strong { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--text-sm); }
  .msg-arquivo-txt small { color: var(--color-text-muted); font-size: var(--text-xs); }
  .msg-link { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-2); border-radius: 0.45rem; border-inline-start: 3px solid var(--color-accent); background: color-mix(in oklch, var(--color-text) 6%, transparent); color: inherit; text-decoration: none; }
  .msg-link img { flex: none; border-radius: var(--radius-sm); background: white; }
  .msg-link span { display: grid; min-inline-size: 0; }
  .msg-link strong { font-size: var(--text-sm); }
  .msg-link small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--color-text-muted); font-size: var(--text-xs); }
  .msg-cita {
    display: grid; gap: 1px; padding: 0.35rem 0.55rem; border-inline-start: 3px solid var(--color-accent); border-radius: 0.4rem;
    background: color-mix(in oklch, var(--color-text) 7%, transparent); text-align: start; font-size: var(--text-xs);
  }
  .msg-cita strong { color: var(--color-accent-text); }
  .msg-cita span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; color: var(--color-text-muted); }
  .msg-reacoes { position: absolute; inset: auto auto -0.95rem 0.5rem; display: flex; gap: 3px; }
  .msg[data-meu] .msg-reacoes { inset-inline: auto 0.5rem; }
  .msg-reacoes button { display: inline-flex; align-items: center; gap: 2px; padding: 0.1rem 0.4rem; border-radius: var(--radius-full); background: var(--color-surface-2); box-shadow: 0 0 0 2px var(--color-bg); font-size: 0.85rem; line-height: 1.3; }
  .msg-reacoes button[data-minha] { background: color-mix(in oklch, var(--color-accent) 35%, var(--color-surface-2)); }
  .msg-reacoes span { font: 600 0.7rem / 1 var(--font-mono); color: var(--color-text-muted); }

  /* Ações ao lado do balão */
  .msg-acoes { display: flex; align-items: center; gap: 2px; align-self: center; opacity: 0; transition: opacity var(--dur-fast) var(--ease-ui); }
  .msg:hover .msg-acoes, .msg:focus-within .msg-acoes { opacity: 1; }
  @media (hover: none) { .msg-acoes { opacity: 0.7; } }
  .msg-acoes button { display: grid; place-items: center; inline-size: 1.9rem; aspect-ratio: 1; border-radius: 50%; color: var(--color-text-muted); }
  @media (hover: hover) { .msg-acoes button:hover { background: var(--color-surface); color: var(--color-text); } }
  .msg-acoes :deep(svg) { inline-size: 1rem; }
  .msg-reagir { position: relative; }
  .msg-paleta {
    position: absolute; inset: auto auto calc(100% + 6px) 50%; z-index: 5; translate: -50% 0; display: flex; gap: 2px; padding: 4px;
    border-radius: var(--radius-full); background: var(--color-surface); box-shadow: 0 10px 30px -10px oklch(0% 0 0 / 0.6);
  }
  .msg-paleta button { inline-size: 2.2rem; font-size: 1.3rem; transition: scale 0.25s cubic-bezier(0.34, 1.5, 0.5, 1); }
  @media (hover: hover) { .msg-paleta button:hover { scale: 1.25; background: none; } }

  /* Descer até o fim */
  .chat-descer {
    position: absolute; inset: auto var(--space-4) 5.2rem auto; z-index: 3; display: grid; place-items: center; inline-size: 2.6rem; aspect-ratio: 1;
    border-radius: 50%; background: var(--color-surface); color: var(--color-text-muted); box-shadow: 0 6px 16px -6px oklch(0% 0 0 / 0.6);
  }
  .chat-descer-n { position: absolute; inset: -6px -4px auto auto; min-inline-size: 1.2rem; padding: 0.1rem 0.3rem; border-radius: var(--radius-full); background: var(--color-accent); color: var(--color-on-accent); font: 600 0.65rem / 1.3 var(--font-mono); }
  .sobe-enter-active, .sobe-leave-active { transition: opacity var(--dur-fast) var(--ease-ui), translate var(--dur-fast) var(--ease-soft); }
  .sobe-enter-from, .sobe-leave-to { opacity: 0; translate: 0 8px; }

  /* Campo de envio */
  .chat-envio { display: grid; gap: var(--space-2); padding: var(--space-2) var(--space-3) var(--space-3); }
  .chat-resp { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3); border-inline-start: 3px solid var(--color-accent); border-radius: var(--radius-sm); background: var(--color-surface); font-size: var(--text-xs); }
  .chat-resp span { flex: 1; min-inline-size: 0; display: grid; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--color-text-muted); }
  .chat-resp strong { color: var(--color-accent-text); }
  .chat-linha { display: flex; align-items: flex-end; gap: var(--space-2); }
  .chat-caixa { flex: 1; display: flex; align-items: flex-end; gap: 2px; min-inline-size: 0; padding: 0.2rem; border-radius: 1.5rem; background: var(--color-surface); box-shadow: 0 1px 1px oklch(0% 0 0 / 0.15); }
  .chat-campo {
    flex: 1; min-inline-size: 0; min-block-size: 2.5rem; max-block-size: 9rem; padding: 0.6rem 0.5rem; resize: none; field-sizing: content;
    border: 0; background: none; color: var(--color-text); font: inherit; line-height: 1.35;
  }
  .chat-campo:focus { outline: none; }
  .chat-caixa:focus-within { box-shadow: 0 0 0 2px color-mix(in oklch, var(--color-accent) 50%, transparent); }
  .chat-btn { display: grid; place-items: center; flex: none; inline-size: 2.5rem; aspect-ratio: 1; border-radius: 50%; color: var(--color-text-muted); transition: color var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { .chat-btn:hover { color: var(--color-text); background: var(--color-surface-2); } }
  .chat-btn :deep(svg) { inline-size: 1.25rem; }
  .chat-enviar {
    flex: none; display: grid; place-items: center; inline-size: 2.9rem; aspect-ratio: 1; border-radius: 50%;
    background: linear-gradient(180deg, color-mix(in srgb, var(--color-accent) 82%, white), color-mix(in srgb, var(--color-accent) 86%, oklch(35% 0.2 264)));
    color: var(--color-on-accent); box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.35), 0 4px 10px -6px oklch(0% 0 0 / 0.6);
    transition: translate 0.3s cubic-bezier(0.34, 1.5, 0.5, 1), opacity var(--dur-fast) var(--ease-ui);
  }
  .chat-enviar :deep(svg) { inline-size: 1.2rem; }
  @media (hover: hover) { .chat-enviar:not(:disabled):hover { translate: 0 -2px; } }
  .chat-enviar:disabled { opacity: 0.45; }
  .chat-gravando { align-items: center; padding: 0.2rem 0.2rem 0.2rem 0; border-radius: 1.5rem; background: var(--color-surface); }
  .grav-ponto { inline-size: 0.7rem; aspect-ratio: 1; border-radius: 50%; background: oklch(62% 0.21 25); animation: pulsar 1s ease-in-out infinite; }
  @keyframes pulsar { 50% { opacity: 0.25; } }
  .grav-tempo { font: 600 var(--text-md) / 1 var(--font-mono); }
  .grav-txt { flex: 1; color: var(--color-text-muted); font-size: var(--text-sm); }

  /* Prévia do anexo */
  .chat-previa { position: absolute; inset: 0; z-index: 6; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; background: var(--color-bg); }
  .chat-previa header { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-2) var(--space-3); }
  .chat-previa-corpo { display: grid; place-items: center; min-block-size: 0; padding: var(--space-4); }
  .chat-previa-corpo img { max-inline-size: 100%; max-block-size: 100%; border-radius: var(--radius-sm); object-fit: contain; }
  .chat-previa-arq { display: grid; justify-items: center; gap: var(--space-2); text-align: center; }
  .chat-previa-arq :deep(svg) { inline-size: 3rem; block-size: 3rem; color: var(--color-accent-text); }
  .chat-previa-arq small { color: var(--color-text-muted); }
  .chat-previa-pe { padding: var(--space-3); }
  .chat-solte { position: absolute; inset: var(--space-3); z-index: 7; display: grid; place-content: center; justify-items: center; gap: var(--space-2); margin: 0; border: 2px dashed var(--color-accent); border-radius: var(--radius-md); background: color-mix(in oklch, var(--color-bg) 85%, transparent); color: var(--color-accent-text); font-weight: 700; pointer-events: none; }
  .chat-solte :deep(svg) { inline-size: 2rem; block-size: 2rem; }

  .foto-tela { position: fixed; inset: 0; z-index: 1200; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; background: oklch(8% 0.01 265 / 0.94); color: white; }
  .foto-tela header { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-4); }
  .foto-tela header span { flex: 1; display: grid; }
  .foto-tela header small { opacity: 0.7; font-size: var(--text-xs); }
  .foto-tela .chat-btn { color: white; }
  .foto-tela img { place-self: center; max-inline-size: 94vw; max-block-size: 100%; object-fit: contain; }
  .foto-tela p { padding: var(--space-3) var(--space-4) var(--space-6); text-align: center; }

  .chat[data-compacto] { background: none; }
  .chat[data-compacto] .chat-lista { padding: var(--space-3); }
  .chat[data-compacto] .msg { max-inline-size: 95%; }
  @media (prefers-reduced-motion: reduce) { .grav-ponto { animation: none; } }
}
</style>
