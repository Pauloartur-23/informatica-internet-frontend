<script setup lang="ts">
/**
 * Lista de mensagens com campo de envio. Serve para o grupo da turma e para o chat da videochamada.
 * Quem usa cuida de buscar e enviar; aqui só mostra, agrupa por dia e rola para o fim quando chega algo novo.
 */
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import type { MensagemGrupo } from '@/api/sala'
import { clock } from '@/composables/format'

const props = withDefaults(defineProps<{
  mensagens: MensagemGrupo[]
  eu: number | undefined
  podeApagarTudo?: boolean
  compacto?: boolean
  placeholder?: string
  enviando?: boolean
  temMais?: boolean
}>(), { placeholder: 'Escreva uma mensagem…' })
const emit = defineEmits<{ enviar: [texto: string, respondeA: number | null]; apagar: [id: number]; mais: [] }>()

const texto = ref('')
const respondendo = ref<MensagemGrupo | null>(null)
const lista = ref<HTMLElement | null>(null)
const porId = computed(() => new Map(props.mensagens.map((m) => [m.id, m])))

const diaFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
function rotuloDia(iso: string) {
  const d = new Date(iso)
  const hoje = new Date()
  const ontem = new Date(Date.now() - 86_400_000)
  if (d.toDateString() === hoje.toDateString()) return 'Hoje'
  if (d.toDateString() === ontem.toDateString()) return 'Ontem'
  return diaFmt.format(d)
}
/** Junta mensagens seguidas da mesma pessoa (até 5 min) e marca a troca de dia. */
const itens = computed(() => props.mensagens.map((m, i) => {
  const ant = props.mensagens[i - 1]
  const novoDia = !ant || new Date(ant.criado_em).toDateString() !== new Date(m.criado_em).toDateString()
  const junto = !novoDia && ant && ant.autor === m.autor && +new Date(m.criado_em) - +new Date(ant.criado_em) < 5 * 60_000
  return { m, novoDia, junto, meu: m.autor === props.eu }
}))

function enviar() {
  const t = texto.value.trim()
  if (!t || props.enviando) return
  emit('enviar', t, respondendo.value?.id ?? null)
  texto.value = ''
  respondendo.value = null
}
function tecla(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    enviar()
  }
}

const pertoDoFim = () => {
  const el = lista.value
  return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 120
}
watch(() => props.mensagens.at(-1)?.id, async (novo, velho) => {
  const ultima = props.mensagens.at(-1)
  const rolar = velho === undefined || pertoDoFim() || ultima?.autor === props.eu
  await nextTick()
  if (rolar && lista.value) lista.value.scrollTop = lista.value.scrollHeight
}, { flush: 'pre' })
</script>

<template>
  <div class="chat" :data-compacto="compacto || undefined">
    <div ref="lista" class="chat-lista" role="log" aria-live="polite" aria-label="Mensagens">
      <button v-if="temMais" type="button" class="chat-mais" @click="emit('mais')">Ver mensagens anteriores</button>
      <slot v-if="!mensagens.length" name="vazio" />
      <template v-for="it in itens" :key="it.m.id">
        <p v-if="it.novoDia" class="chat-dia"><span>{{ rotuloDia(it.m.criado_em) }}</span></p>
        <div class="msg" :data-meu="it.meu || undefined" :data-junto="it.junto || undefined" :data-apagada="it.m.apagada || undefined">
          <UserAvatar v-if="!it.meu && !it.junto" :name="it.m.autor_nome" :foto="it.m.autor_foto" size="sm" class="msg-foto" />
          <span v-else-if="!it.meu" class="msg-foto" aria-hidden="true" />
          <div class="msg-corpo">
            <p v-if="!it.junto && !it.meu" class="msg-autor">{{ it.m.autor_nome }}</p>
            <div class="msg-balao">
              <p v-if="it.m.responde_a && porId.get(it.m.responde_a)" class="msg-cita">
                <strong>{{ porId.get(it.m.responde_a)!.autor_nome }}</strong>
                {{ porId.get(it.m.responde_a)!.apagada ? 'Mensagem apagada' : porId.get(it.m.responde_a)!.texto }}
              </p>
              <p class="msg-texto">{{ it.m.apagada ? 'Mensagem apagada' : it.m.texto }}</p>
              <time class="msg-hora" :datetime="it.m.criado_em">{{ clock(it.m.criado_em) }}</time>
            </div>
          </div>
          <div v-if="!it.m.apagada" class="msg-acoes">
            <button type="button" :aria-label="`Responder ${it.m.autor_nome}`" title="Responder" @click="respondendo = it.m"><AppIcon name="undo" /></button>
            <button v-if="it.meu || podeApagarTudo" type="button" aria-label="Apagar mensagem" title="Apagar" @click="emit('apagar', it.m.id)"><AppIcon name="trash" /></button>
          </div>
        </div>
      </template>
    </div>

    <form class="chat-envio" @submit.prevent="enviar">
      <p v-if="respondendo" class="chat-resp">
        <span>Respondendo a <strong>{{ respondendo.autor_nome }}</strong>: {{ respondendo.texto }}</span>
        <button type="button" aria-label="Cancelar resposta" @click="respondendo = null"><AppIcon name="x" /></button>
      </p>
      <div class="chat-linha">
        <textarea v-model="texto" rows="1" class="chat-campo" :placeholder="placeholder" aria-label="Mensagem" maxlength="4000" @keydown="tecla" />
        <button type="submit" class="chat-enviar" :disabled="!texto.trim() || enviando" aria-label="Enviar"><AppIcon name="send" /></button>
      </div>
    </form>
  </div>
</template>

<style scoped>
@layer components {
  .chat { display: grid; grid-template-rows: minmax(0, 1fr) auto; min-block-size: 0; block-size: 100%; }
  .chat-lista { display: flex; flex-direction: column; gap: 2px; min-block-size: 0; overflow-y: auto; padding: var(--space-4); overscroll-behavior: contain; }
  .chat-mais { align-self: center; margin-block-end: var(--space-3); padding: var(--space-1) var(--space-3); border: var(--line); border-radius: var(--radius-sm); font-size: var(--text-xs); color: var(--color-text-muted); }
  .chat-dia { display: flex; align-items: center; gap: var(--space-3); margin: var(--space-4) 0 var(--space-2); color: var(--color-text-muted); font: 500 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.06em; }
  .chat-dia::before, .chat-dia::after { content: ''; flex: 1; block-size: 1px; background: var(--color-line); }

  .msg { position: relative; display: flex; align-items: flex-end; gap: var(--space-2); max-inline-size: min(36rem, 88%); margin-block-start: var(--space-3); }
  .msg[data-junto] { margin-block-start: 2px; }
  .msg[data-meu] { align-self: flex-end; flex-direction: row-reverse; }
  .msg-foto { flex: none; inline-size: 2rem; }
  .msg-corpo { display: grid; gap: 2px; min-inline-size: 0; }
  .msg-autor { margin: 0 0 0 var(--space-2); color: var(--color-text-muted); font-size: var(--text-xs); font-weight: 600; }
  .msg-balao { display: grid; gap: var(--space-1); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md); border-end-start-radius: 4px; background: var(--color-surface-2); }
  .msg[data-meu] .msg-balao { border-end-start-radius: var(--radius-md); border-end-end-radius: 4px; background: var(--color-accent); color: var(--color-on-accent); }
  .msg[data-apagada] .msg-balao { background: transparent; border: 1px dashed var(--color-line); color: var(--color-text-muted); font-style: italic; }
  .msg-texto { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  .msg-hora { justify-self: end; font: 500 0.65rem / 1 var(--font-mono); opacity: 0.65; }
  .msg-cita { margin: 0; padding: var(--space-1) var(--space-2); border-inline-start: 2px solid currentColor; border-radius: 4px; background: color-mix(in oklch, currentColor 8%, transparent); font-size: var(--text-xs); opacity: 0.85; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .msg-cita strong { display: block; }
  .msg-acoes { display: flex; gap: 2px; align-self: center; opacity: 0; transition: opacity var(--dur-fast, 0.2s); }
  .msg:hover .msg-acoes, .msg:focus-within .msg-acoes { opacity: 1; }
  @media (hover: none) { .msg-acoes { opacity: 0.6; } }
  .msg-acoes button { display: grid; place-items: center; inline-size: 1.75rem; aspect-ratio: 1; border-radius: var(--radius-sm); color: var(--color-text-muted); }
  .msg-acoes button:hover { background: var(--color-surface-2); color: var(--color-text); }
  .msg-acoes :deep(svg) { inline-size: 0.9rem; block-size: 0.9rem; }

  .chat-envio { display: grid; gap: var(--space-2); padding: var(--space-3) var(--space-4); border-block-start: var(--line); background: var(--color-surface); }
  .chat-resp { display: flex; align-items: center; gap: var(--space-2); margin: 0; padding: var(--space-1) var(--space-2); border-inline-start: 2px solid var(--color-accent); color: var(--color-text-muted); font-size: var(--text-xs); }
  .chat-resp span { flex: 1; min-inline-size: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .chat-linha { display: flex; align-items: flex-end; gap: var(--space-2); }
  .chat-campo {
    flex: 1; min-inline-size: 0; max-block-size: 8rem; padding: var(--space-2) var(--space-3); resize: none; field-sizing: content;
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-bg); color: var(--color-text); font: inherit;
  }
  .chat-campo:focus { outline: none; border-color: var(--color-accent); }
  .chat-enviar { flex: none; display: grid; place-items: center; inline-size: 2.6rem; block-size: 2.6rem; border-radius: var(--radius-sm); background: var(--color-accent); color: var(--color-on-accent); }
  .chat-enviar:disabled { opacity: 0.4; }
  .chat[data-compacto] .chat-lista { padding: var(--space-3); }
  .chat[data-compacto] .msg { max-inline-size: 95%; }
}
</style>
