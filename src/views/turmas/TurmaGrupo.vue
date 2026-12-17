<script setup lang="ts">
/** Grupo de mensagens da turma. Busca o que é novo a cada 3 segundos com a aba visível. */
import { inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ChatLista from '@/components/conversa/ChatLista.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import { conversasApi, turmasApi, type Matricula, type MensagemGrupo } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { TURMA_KEY } from '@/composables/turma'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { useAuthStore } from '@/stores/auth'
import { naoLidasGrupo } from '@/composables/grupo'
import PessoaCartao from '@/components/turmas/PessoaCartao.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { siglaTurma, turmaHue } from '@/composables/turma'

const { turma, souProfessor } = inject(TURMA_KEY)!
const auth = useAuthStore()
const toast = useToast()
const confirmar = useConfirm()

const mensagens = ref<MensagemGrupo[]>([])
const pessoas = ref<Matricula[]>([])
const carregando = ref(true)
const erro = ref('')
const enviando = ref(false)
const temMais = ref(false)

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    const [m, p] = await Promise.all([conversasApi.listar(turma.value.id), turmasApi.pessoas(turma.value.id)])
    mensagens.value = m
    pessoas.value = p
    temMais.value = m.length >= 60
    delete naoLidasGrupo.value[turma.value.id]
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
watch(() => turma.value.id, carregar, { immediate: true })

let ciclo = 0
async function buscarNovas() {
  if (document.hidden || carregando.value) return
  ciclo++
  try {
    // A cada 3 ciclos busca as últimas de novo para pegar reações e mensagens apagadas
    if (ciclo % 3 === 0) {
      const recentes = await conversasApi.listar(turma.value.id)
      const mapa = new Map(recentes.map((m) => [m.id, m]))
      mensagens.value = [
        ...mensagens.value.map((m) => mapa.get(m.id) ?? m),
        ...recentes.filter((n) => !mensagens.value.some((m) => m.id === n.id)),
      ]
      return
    }
    const ultima = mensagens.value.at(-1)?.id ?? 0
    const novas = await conversasApi.listar(turma.value.id, { depois: ultima })
    if (novas.length) mensagens.value = [...mensagens.value, ...novas.filter((n) => !mensagens.value.some((m) => m.id === n.id))]
  } catch { /* tenta de novo no próximo ciclo */ }
}
let timer: number | undefined
onMounted(() => { timer = window.setInterval(buscarNovas, 3000) })
onBeforeUnmount(() => window.clearInterval(timer))

async function anteriores() {
  const primeira = mensagens.value[0]?.id
  if (!primeira) return
  try {
    const velhas = await conversasApi.listar(turma.value.id, { antes: primeira })
    mensagens.value = [...velhas, ...mensagens.value]
    temMais.value = velhas.length >= 60
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

async function enviar(texto: string, respondeA: number | null) {
  enviando.value = true
  try {
    const m = await conversasApi.enviar(turma.value.id, texto, { responde_a: respondeA })
    mensagens.value = [...mensagens.value, m]
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    enviando.value = false
  }
}
async function enviarAnexo(arquivo: Blob, nome: string, extra: { texto?: string; duracao?: number; responde_a?: number | null }) {
  enviando.value = true
  try {
    const m = await conversasApi.enviarAnexo(turma.value.id, arquivo, nome, extra)
    mensagens.value = [...mensagens.value, m]
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    enviando.value = false
  }
}
async function reagir(id: number, emoji: string) {
  try {
    const m = await conversasApi.reagir(id, emoji)
    mensagens.value = mensagens.value.map((x) => (x.id === id ? m : x))
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
const cartaoAberto = ref(false)
const pessoaAberta = ref<number | null>(null)
function abrirPessoa(id: number) {
  pessoaAberta.value = id
  cartaoAberto.value = true
}
async function apagar(id: number) {
  if (!(await confirmar({ title: 'Apagar mensagem?', text: 'Todos vão ver "Mensagem apagada" no lugar.', confirmLabel: 'Apagar', danger: true }))) return
  try {
    await conversasApi.apagar(id)
    mensagens.value = mensagens.value.map((m) => (m.id === id ? { ...m, apagada: true, texto: '' } : m))
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
</script>

<template>
  <div class="grupo">
    <ApiStatus :error="erro" @retry="carregar" />
    <SkeletonBlock v-if="carregando" height="28rem" />
    <template v-else>
      <section class="grupo-chat" aria-label="Conversa da turma">
        <header class="grupo-topo">
          <span class="grupo-chip" :style="{ '--h': turmaHue(turma) }" aria-hidden="true">{{ siglaTurma(turma.nome) }}</span>
          <span class="grupo-nome">
            <strong>{{ turma.nome }}</strong>
            <small>{{ pessoas.map((p) => (p.usuario.name || p.usuario.email).split(' ')[0]).slice(0, 6).join(', ') }}{{ pessoas.length > 6 ? ` e mais ${pessoas.length - 6}` : '' }}</small>
          </span>
          <span class="grupo-conta"><AppIcon name="users" />{{ pessoas.length }}</span>
        </header>
        <ChatLista
          :mensagens="mensagens" :eu="auth.user?.id" :pode-apagar-tudo="souProfessor" :enviando="enviando" :tem-mais="temMais" completo
          placeholder="Mensagem" @enviar="enviar" @anexo="enviarAnexo" @reagir="reagir" @apagar="apagar" @mais="anteriores"
        >
          <template #vazio>
            <EmptyState icon="chats" title="Nenhuma mensagem ainda" text="Diga oi, combine um trabalho ou tire uma dúvida com a turma." compact />
          </template>
        </ChatLista>
      </section>
      <aside class="grupo-lado" aria-label="Quem está no grupo">
        <p class="grupo-tit">No grupo · {{ pessoas.length }}</p>
        <ul role="list" class="grupo-pessoas">
          <li v-for="p in pessoas" :key="p.id">
            <button type="button" class="grupo-pessoa" :aria-label="`Ver o perfil de ${p.usuario.name || p.usuario.email}`" @click="abrirPessoa(p.usuario.id)">
              <UserAvatar :name="p.usuario.name || p.usuario.email" :foto="p.usuario.foto" size="sm" />
              <span>{{ p.usuario.name || p.usuario.email }}</span>
              <small v-if="p.papel === 'professor'">Professor</small>
            </button>
          </li>
        </ul>
      </aside>
      <PessoaCartao v-model="cartaoAberto" :turma-id="turma.id" :usuario-id="pessoaAberta" />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .grupo { display: grid; gap: var(--space-4); }
  @media (min-width: 60rem) { .grupo { grid-template-columns: minmax(0, 1fr) 15rem; } }
  .grupo-chat { display: grid; grid-template-rows: auto minmax(0, 1fr); block-size: min(76dvh, 48rem); min-block-size: 26rem; border-radius: var(--radius-md); overflow: hidden; background: var(--color-surface); }
  .grupo-topo { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); background: var(--color-surface); }
  .grupo-chip {
    display: grid; place-items: center; flex: none; inline-size: 2.6rem; aspect-ratio: 1; border-radius: 50%;
    background: linear-gradient(135deg, oklch(58% 0.15 var(--h)), oklch(42% 0.13 calc(var(--h) + 20))); color: oklch(98% 0.01 var(--h)); font: 700 0.72rem / 1 var(--font-mono);
  }
  .grupo-nome { flex: 1; display: grid; min-inline-size: 0; }
  .grupo-nome strong { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .grupo-nome small { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--color-text-muted); font-size: var(--text-xs); }
  .grupo-conta { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-text-muted); font: 600 var(--text-xs) / 1 var(--font-mono); }
  .grupo-conta :deep(svg) { inline-size: 1rem; }
  .grupo-pessoa { display: flex; align-items: center; gap: var(--space-2); inline-size: 100%; min-inline-size: 0; padding: var(--space-1) var(--space-2); border-radius: var(--radius-sm); text-align: start; color: inherit; font-size: var(--text-sm); transition: background-color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { .grupo-pessoa:hover { background: var(--color-surface); } }
  .grupo-lado { display: grid; gap: var(--space-3); align-content: start; }
  @media (max-width: 59.99rem) { .grupo-lado { display: none; } }
  .grupo-tit { margin: 0; color: var(--color-text-muted); font: 600 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; }
  .grupo-pessoas { display: grid; gap: var(--space-2); margin: 0; padding: 0; max-block-size: 40rem; overflow-y: auto; }
  .grupo-pessoas li { min-inline-size: 0; }
  .grupo-pessoas span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .grupo-pessoas small { margin-inline-start: auto; color: var(--color-accent-text); font: 500 0.65rem / 1 var(--font-mono); text-transform: uppercase; }
}
</style>
