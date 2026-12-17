<script setup lang="ts">
/** Professores e alunos da turma. O professor pode convidar, promover ou remover pessoas. */
import { computed, inject, onMounted, ref } from 'vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import UiDropdown, { type MenuItem } from '@/components/kit/UiDropdown.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import UiButton from '@/components/kit/UiButton.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import CodigoTicket from '@/components/turmas/CodigoTicket.vue'
import { turmasApi, type Matricula } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { TURMA_KEY } from '@/composables/turma'
import { useConfirm } from '@/composables/useConfirm'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import { useTurmasStore } from '@/stores/turmas'

const { turma, souProfessor } = inject(TURMA_KEY)!
const auth = useAuthStore()
const router = useRouter()
const turmas = useTurmasStore()
const confirm = useConfirm()
const toast = useToast()
const pessoas = ref<Matricula[]>([])
const carregando = ref(true)
const erro = ref('')

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    pessoas.value = await turmasApi.pessoas(turma.value.id)
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const professores = computed(() => pessoas.value.filter((p) => p.papel === 'professor'))
const alunos = computed(() => pessoas.value.filter((p) => p.papel === 'aluno').sort((a, b) => (a.usuario.name || a.usuario.email).localeCompare(b.usuario.name || b.usuario.email)))
const nome = (m: Matricula) => m.usuario.name || m.usuario.email.split('@')[0]!

function acoes(m: Matricula): MenuItem[] {
  return [
    m.papel === 'aluno'
      ? { label: 'Tornar professor', icon: 'shield', action: () => mudar(m, 'professor') }
      : { label: 'Tornar aluno', icon: 'user', action: () => mudar(m, 'aluno') },
    { label: 'Remover da turma', icon: 'trash', danger: true, action: () => remover(m) },
  ]
}
async function mudar(m: Matricula, papel: 'professor' | 'aluno') {
  try {
    await turmasApi.gerenciarPessoa(turma.value.id, m.usuario.id, papel)
    m.papel = papel
    toast.show(`${nome(m)} agora é ${papel}.`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
async function remover(m: Matricula) {
  if (!(await confirm({ title: `Remover ${nome(m)}?`, text: 'A pessoa perde o acesso à turma. Ela pode voltar com o código.', confirmLabel: 'Remover', danger: true }))) return
  try {
    await turmasApi.gerenciarPessoa(turma.value.id, m.usuario.id, 'remover')
    pessoas.value = pessoas.value.filter((p) => p.id !== m.id)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
async function sair() {
  if (!(await confirm({ title: 'Sair da turma?', text: 'Você deixa de ver as atividades. Dá para voltar com o código.', confirmLabel: 'Sair', danger: true }))) return
  try {
    await turmasApi.sair(turma.value.id)
    turmas.remover(turma.value.id)
    router.push('/turmas')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
</script>

<template>
  <div class="pessoas">
    <ApiStatus :error="erro" @retry="carregar" />
    <CodigoTicket v-if="souProfessor" :codigo="turma.codigo" :nome="turma.nome" compact class="convite" />

    <section v-for="g in [{ id: 'prof', titulo: 'Professores', lista: professores }, { id: 'alunos', titulo: 'Alunos', lista: alunos }]" :key="g.id" class="grupo" :aria-labelledby="`g-${g.id}`">
      <h2 :id="`g-${g.id}`" class="grupo-titulo">{{ g.titulo }} <span class="num muted">{{ carregando ? '' : g.lista.length }}</span></h2>
      <div v-if="carregando"><SkeletonBlock :lines="2" /></div>
      <EmptyState v-else-if="!g.lista.length" icon="users" title="Ninguém ainda" :text="souProfessor ? 'Passe o código para os alunos entrarem.' : undefined" compact />
      <ul v-else role="list" class="lista">
        <li v-for="m in g.lista" :key="m.id" class="pessoa">
          <UserAvatar :name="nome(m)" size="sm" />
          <span class="quem"><strong>{{ nome(m) }}<span v-if="m.usuario.id === auth.user?.id" class="muted"> (você)</span></strong><span class="muted small">{{ m.usuario.email }}</span></span>
          <UiDropdown v-if="souProfessor && m.usuario.id !== turma.dono && m.usuario.id !== auth.user?.id" :label="`Opções para ${nome(m)}`" icon="more" icon-only :items="acoes(m)" />
        </li>
      </ul>
    </section>

    <div v-if="turma.dono !== auth.user?.id" class="sair">
      <UiButton label="Sair da turma" variant="ghost" icon="logout" @click="sair" />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .pessoas { display: grid; gap: var(--space-6); max-inline-size: 48rem; }
  .grupo { display: grid; gap: var(--space-3); }
  .grupo-titulo { display: flex; align-items: baseline; gap: var(--space-3); padding-block-end: var(--space-2); border-block-end: 1px solid var(--color-accent); color: var(--color-accent-text); font-size: var(--text-lg); letter-spacing: -0.02em; }
  .convite { max-inline-size: 26rem; }
  .lista { display: grid; }
  .pessoa { display: flex; align-items: center; gap: var(--space-3); padding-block: var(--space-3); border-block-end: var(--line); }
  .quem { display: grid; flex: 1; min-inline-size: 0; }
  .small { font-size: var(--text-sm); }
  .sair { display: flex; justify-content: flex-end; }
}
</style>
