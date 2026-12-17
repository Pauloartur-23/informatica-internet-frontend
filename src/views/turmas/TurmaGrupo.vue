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

async function buscarNovas() {
  if (document.hidden || carregando.value) return
  const ultima = mensagens.value.at(-1)?.id ?? 0
  try {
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
        <ChatLista
          :mensagens="mensagens" :eu="auth.user?.id" :pode-apagar-tudo="souProfessor" :enviando="enviando" :tem-mais="temMais"
          :placeholder="`Mensagem para ${turma.nome}`" @enviar="enviar" @apagar="apagar" @mais="anteriores"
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
            <UserAvatar :name="p.usuario.name || p.usuario.email" :foto="p.usuario.foto" size="sm" />
            <span>{{ p.usuario.name || p.usuario.email }}</span>
            <small v-if="p.papel === 'professor'">Professor</small>
          </li>
        </ul>
      </aside>
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .grupo { display: grid; gap: var(--space-4); }
  @media (min-width: 60rem) { .grupo { grid-template-columns: minmax(0, 1fr) 15rem; } }
  .grupo-chat { block-size: min(72dvh, 46rem); min-block-size: 24rem; border: var(--line); border-radius: var(--radius-sm); overflow: hidden; background: var(--color-bg); }
  .grupo-lado { display: grid; gap: var(--space-3); align-content: start; }
  @media (max-width: 59.99rem) { .grupo-lado { display: none; } }
  .grupo-tit { margin: 0; color: var(--color-text-muted); font: 600 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; }
  .grupo-pessoas { display: grid; gap: var(--space-2); margin: 0; padding: 0; max-block-size: 40rem; overflow-y: auto; }
  .grupo-pessoas li { display: flex; align-items: center; gap: var(--space-2); font-size: var(--text-sm); min-inline-size: 0; }
  .grupo-pessoas span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .grupo-pessoas small { margin-inline-start: auto; color: var(--color-accent-text); font: 500 0.65rem / 1 var(--font-mono); text-transform: uppercase; }
}
</style>
