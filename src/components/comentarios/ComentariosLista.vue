<script setup lang="ts">
/**
 * Comentários de um aviso ou de uma atividade.
 * Na atividade, `aluno` (professor) ou `particular` (aluno) mostram a conversa só entre os dois.
 */
import { computed, onMounted, ref } from 'vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { comentariosApi, type AlvoComentario, type Comentario } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { relative } from '@/composables/format'

const props = withDefaults(defineProps<{ alvo: AlvoComentario; souProfessor?: boolean; placeholder?: string; inicial?: number; recolher?: boolean }>(), { inicial: 0, recolher: false })
const emit = defineEmits<{ total: [n: number] }>()
const auth = useAuthStore()
const toast = useToast()
const lista = ref<Comentario[] | null>(null)
const aberto = ref(!props.recolher)
const texto = ref('')
const enviando = ref(false)

async function carregar() {
  try {
    lista.value = await comentariosApi.listar(props.alvo)
    emit('total', lista.value.length)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
onMounted(() => { if (aberto.value) carregar() })
function abrir() {
  aberto.value = !aberto.value
  if (aberto.value && !lista.value) carregar()
}
const total = computed(() => lista.value?.length ?? props.inicial)

async function enviar() {
  const t = texto.value.trim()
  if (!t) return
  enviando.value = true
  try {
    const a = props.alvo as Record<string, number | boolean | undefined>
    const c = await comentariosApi.criar({
      texto: t,
      aviso: a.aviso as number | undefined,
      atividade: a.atividade as number | undefined,
      aluno: (a.aluno as number | undefined) ?? (a.particular ? auth.user?.id ?? null : null),
    })
    lista.value = [...(lista.value ?? []), c]
    emit('total', lista.value.length)
    texto.value = ''
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    enviando.value = false
  }
}
async function apagar(c: Comentario) {
  try {
    await comentariosApi.apagar(c.id)
    lista.value = (lista.value ?? []).filter((x) => x.id !== c.id)
    emit('total', lista.value.length)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
function tecla(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() }
}
</script>

<template>
  <div class="cm">
    <button v-if="recolher" type="button" class="cm-abrir" :aria-expanded="aberto" @click="abrir">
      <AppIcon name="comment" /> {{ total ? `${total} ${total === 1 ? 'comentário' : 'comentários'}` : 'Comentar' }}
    </button>
    <template v-if="aberto">
      <ul v-if="lista?.length" class="cm-lista" role="list">
        <li v-for="c in lista" :key="c.id" class="cm-item">
          <UserAvatar :name="c.autor_nome" size="xs" />
          <div class="cm-corpo">
            <p class="cm-quem"><strong>{{ c.autor_nome }}</strong><span v-if="c.autor_professor" class="cm-prof">professor</span><span class="muted">{{ relative(c.criado_em) }}</span></p>
            <p class="cm-texto">{{ c.texto }}</p>
          </div>
          <button v-if="c.autor === auth.user?.id || souProfessor" type="button" class="cm-apagar" aria-label="Apagar comentário" title="Apagar" @click="apagar(c)"><AppIcon name="x" /></button>
        </li>
      </ul>
      <form class="cm-form" @submit.prevent="enviar">
        <UserAvatar :name="auth.user?.name || auth.user?.email || 'Você'" :foto="auth.user?.foto" size="xs" />
        <label class="visually-hidden" :for="`cm-${JSON.stringify(alvo)}`">Escrever comentário</label>
        <textarea :id="`cm-${JSON.stringify(alvo)}`" v-model="texto" class="cm-campo" rows="1" maxlength="3000" :placeholder="placeholder ?? 'Escreva um comentário…'" @keydown="tecla" />
        <button type="submit" class="cm-enviar" :disabled="!texto.trim() || enviando" aria-label="Enviar comentário" title="Enviar (Enter)"><AppIcon name="send" /></button>
      </form>
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .cm { display: grid; gap: var(--space-3); }
  .cm-abrir { justify-self: start; display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.2rem; padding: 0 var(--space-2); margin-inline-start: calc(var(--space-2) * -1); border: 0; border-radius: var(--radius-sm); background: none; color: var(--color-text-muted); font-size: var(--text-sm); font-weight: 600; }
  @media (hover: hover) { .cm-abrir:hover { color: var(--color-text); background: var(--color-surface-2); } }
  .cm-lista { display: grid; gap: var(--space-3); list-style: none; padding: 0; }
  .cm-item { display: grid; grid-template-columns: auto 1fr auto; gap: var(--space-3); align-items: start; }
  .cm-corpo { display: grid; gap: 2px; min-inline-size: 0; }
  .cm-quem { display: flex; align-items: baseline; gap: var(--space-2); flex-wrap: wrap; font-size: var(--text-sm); }
  .cm-quem .muted { font-size: var(--text-xs); }
  .cm-prof { padding: 0 6px; border-radius: 4px; background: color-mix(in srgb, var(--color-accent) 16%, transparent); color: var(--color-accent-text); font: 600 var(--text-xs) / 1.6 var(--font-mono); }
  .cm-texto { white-space: pre-wrap; overflow-wrap: anywhere; font-size: var(--text-sm); }
  .cm-apagar { display: grid; place-items: center; inline-size: 1.8rem; aspect-ratio: 1; border: 0; border-radius: var(--radius-sm); background: none; color: var(--color-text-muted); opacity: 0; transition: opacity var(--dur-fast) var(--ease-ui); }
  .cm-item:hover .cm-apagar, .cm-apagar:focus-visible { opacity: 1; }
  @media (hover: none) { .cm-apagar { opacity: 0.7; } }
  .cm-form { display: grid; grid-template-columns: auto 1fr auto; gap: var(--space-3); align-items: center; }
  .cm-campo {
    min-block-size: 2.5rem; max-block-size: 9rem; padding: 0.55rem var(--space-4); resize: none; field-sizing: content;
    border: var(--line); border-radius: var(--radius-full); background: var(--color-surface); color: var(--color-text); font: inherit; font-size: var(--text-sm);
  }
  .cm-campo:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 1px; }
  .cm-enviar { display: grid; place-items: center; inline-size: 2.5rem; aspect-ratio: 1; border: 0; border-radius: 50%; background: var(--color-accent); color: var(--color-on-accent); }
  .cm-enviar:disabled { background: var(--color-surface-2); color: var(--color-text-muted); }
}
</style>
