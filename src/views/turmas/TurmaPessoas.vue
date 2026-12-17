<script setup lang="ts">
import PessoaCartao from '@/components/turmas/PessoaCartao.vue'
/** Professores e alunos da turma. O professor pode convidar, promover ou remover pessoas. */
import { computed, inject, onMounted, ref } from 'vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import UiDropdown, { type MenuItem } from '@/components/kit/UiDropdown.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import UiButton from '@/components/kit/UiButton.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import CodigoTicket from '@/components/turmas/CodigoTicket.vue'
import ConvidarModal from '@/components/turmas/ConvidarModal.vue'
import { notasApi, turmasApi, type LinhaNotas, type Matricula } from '@/api/sala'
import UiBadge from '@/components/kit/UiBadge.vue'
import { SITUACAO, fmtNota } from '@/composables/notas'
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
const busca = ref('')
const convidando = ref(false)
const notas = ref(new Map<number, LinhaNotas>())
const notaMaxima = ref('10')

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    pessoas.value = await turmasApi.pessoas(turma.value.id)
    if (souProfessor.value) {
      notasApi.turma(turma.value.id).then((n) => {
        notas.value = new Map(n.alunos.map((a) => [a.aluno.id, a]))
        notaMaxima.value = n.nota_maxima
      }).catch(() => {})
    }
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const professores = computed(() => pessoas.value.filter((p) => p.papel === 'professor'))
const alunos = computed(() => {
  const t = busca.value.trim().toLowerCase()
  return pessoas.value
    .filter((p) => p.papel === 'aluno' && (!t || `${p.usuario.name} ${p.usuario.email}`.toLowerCase().includes(t)))
    .sort((a, b) => (a.usuario.name || a.usuario.email).localeCompare(b.usuario.name || b.usuario.email))
})
const totalAlunos = computed(() => pessoas.value.filter((p) => p.papel === 'aluno').length)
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

const cartaoAberto = ref(false)
const pessoaAberta = ref<number | null>(null)
function abrirPessoa(m: { usuario: { id: number } }) {
  pessoaAberta.value = m.usuario.id
  cartaoAberto.value = true
}
</script>

<template>
  <div class="pessoas">
    <aside class="lado">
      <CodigoTicket v-if="souProfessor" :codigo="turma.codigo" :nome="turma.nome" compact />
      <UiButton v-if="souProfessor" label="Convidar por e-mail" icon="mail" variant="primary" block @click="convidando = true" />
      <ConvidarModal v-if="souProfessor" v-model="convidando" :turma-id="turma.id" :turma-nome="turma.nome" :codigo="turma.codigo" />
      <dl class="numeros">
        <div><dt class="label muted">Alunos</dt><dd class="num">{{ carregando ? '—' : totalAlunos }}</dd></div>
        <div><dt class="label muted">Professores</dt><dd class="num">{{ carregando ? '—' : professores.length }}</dd></div>
      </dl>
      <UiButton v-if="turma.dono !== auth.user?.id" label="Sair da turma" variant="ghost" icon="logout" @click="sair" />
    </aside>
    <PessoaCartao v-model="cartaoAberto" :turma-id="turma.id" :usuario-id="pessoaAberta" />

    <div class="principal">
      <ApiStatus :error="erro" @retry="carregar" />

      <section class="grupo" aria-labelledby="g-prof">
        <h2 id="g-prof" class="grupo-titulo">Professores</h2>
        <SkeletonBlock v-if="carregando" height="4.5rem" />
        <ul v-else role="list" class="profs">
          <li v-for="m in professores" :key="m.id" class="prof">
            <button type="button" class="abrir-pessoa" :aria-label="`Ver o perfil de ${nome(m)}`" @click="abrirPessoa(m)">
              <UserAvatar :name="nome(m)" :foto="m.usuario.foto" size="md" />
              <span class="quem"><strong>{{ nome(m) }}<span v-if="m.usuario.id === auth.user?.id" class="muted"> (você)</span></strong><span class="muted small">{{ m.usuario.id === turma.dono ? 'Criou a turma' : m.usuario.email }}</span><span v-if="m.usuario.bio" class="bio">{{ m.usuario.bio }}</span></span>
            </button>
            <UiDropdown v-if="souProfessor && m.usuario.id !== turma.dono && m.usuario.id !== auth.user?.id" :label="`Opções para ${nome(m)}`" icon="more" icon-only :items="acoes(m)" />
          </li>
        </ul>
      </section>

      <section class="grupo" aria-labelledby="g-alunos">
        <div class="grupo-cab">
          <h2 id="g-alunos" class="grupo-titulo">Alunos <span class="num muted">{{ carregando ? '' : totalAlunos }}</span></h2>
          <input v-if="totalAlunos > 6" v-model="busca" type="search" class="ui-input busca" placeholder="Buscar aluno" aria-label="Buscar aluno" />
        </div>
        <div v-if="carregando" class="grade"><SkeletonBlock v-for="i in 6" :key="i" height="4.5rem" /></div>
        <EmptyState v-else-if="!totalAlunos" icon="users" title="Ninguém ainda" :text="souProfessor ? 'Passe o código ou mostre o QR Code para os alunos entrarem.' : undefined" compact />
        <p v-else-if="!alunos.length" class="muted">Ninguém com esse nome.</p>
        <ul v-else role="list" class="grade">
          <li v-for="m in alunos" :key="m.id" class="aluno">
            <button type="button" class="abrir-pessoa" :aria-label="`Ver o perfil de ${nome(m)}`" @click="abrirPessoa(m)">
            <UserAvatar :name="nome(m)" :foto="m.usuario.foto" size="md" />
            <span class="quem">
              <strong>{{ nome(m) }}<span v-if="m.usuario.id === auth.user?.id" class="muted"> (você)</span></strong>
              <span class="muted small">{{ m.usuario.email }}</span>
              <span v-if="souProfessor && notas.get(m.usuario.id)" class="aluno-nota">
                <span class="num"><strong>{{ fmtNota(notas.get(m.usuario.id)!.final) }}</strong> / {{ fmtNota(notaMaxima) }}</span>
                <UiBadge :label="SITUACAO[notas.get(m.usuario.id)!.situacao].label" :tone="SITUACAO[notas.get(m.usuario.id)!.situacao].tone" dot />
              </span>
            </span>
            </button>
            <UiDropdown v-if="souProfessor && m.usuario.id !== auth.user?.id" :label="`Opções para ${nome(m)}`" icon="more" icon-only :items="acoes(m)" />
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .abrir-pessoa { display: flex; align-items: center; gap: var(--space-3); flex: 1; min-inline-size: 0; margin: calc(var(--space-2) * -1); padding: var(--space-2); border-radius: var(--radius-md); text-align: start; color: inherit; transition: background-color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { .abrir-pessoa:hover { background: var(--color-surface-2); } .abrir-pessoa:hover :deep(.avatar) { scale: 1.06; } }
  .abrir-pessoa :deep(.avatar) { transition: scale 0.35s cubic-bezier(0.34, 1.5, 0.5, 1); }
  .bio { margin-block-start: var(--space-1); color: var(--color-text); font-size: var(--text-sm); line-height: var(--leading-snug); }
  .pessoas { display: grid; gap: var(--space-6); align-items: start; }
  .lado { display: grid; gap: var(--space-4); }
  .numeros { display: flex; gap: var(--space-8); padding: var(--space-4); background: var(--color-surface); border-radius: var(--radius-sm); }
  .numeros div { display: grid; gap: 2px; }
  .numeros dd { font-size: 1.6rem; font-weight: 700; letter-spacing: -0.03em; }
  .principal { display: grid; gap: var(--space-8); min-inline-size: 0; }
  .grupo { display: grid; gap: var(--space-3); }
  .grupo-cab { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; }
  .grupo-titulo { display: flex; align-items: baseline; gap: var(--space-2); font-size: var(--text-lg); letter-spacing: -0.02em; }
  .busca { max-inline-size: 16rem; min-block-size: 2.4rem; }
  .profs { display: flex; flex-wrap: wrap; gap: var(--space-3); }
  .prof, .aluno { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); border-radius: var(--radius-sm); background: var(--color-surface); }
  .prof { min-inline-size: min(100%, 20rem); border-color: color-mix(in srgb, var(--color-accent) 40%, transparent); }
  .grade { display: grid; gap: var(--space-2); grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); }
  .quem { display: grid; gap: 1px; flex: 1; min-inline-size: 0; }
  .quem > strong, .quem > .small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .aluno-nota { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1) var(--space-2); margin-block-start: var(--space-1); font-size: var(--text-xs); color: var(--color-text-muted); }
  .aluno-nota strong { color: var(--color-text); font-size: var(--text-sm); }
  .small { font-size: var(--text-sm); }
  @media (width >= 64rem) {
    .pessoas { grid-template-columns: minmax(15rem, 20rem) minmax(0, 1fr); }
    .lado { position: sticky; inset-block-start: calc(var(--topbar-h) + var(--space-6)); }
  }
}
</style>
