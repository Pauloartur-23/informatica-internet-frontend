<script setup lang="ts">
/**
 * Trilhas da turma: sequências de atividades, como um cursinho.
 * Aluno vê o caminho com o que já fez, o próximo passo e o certificado no fim.
 * Professor monta a trilha escolhendo e ordenando atividades e acompanha quem concluiu.
 */
import { computed, inject, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import UiButton from '@/components/kit/UiButton.vue'
import UiModal from '@/components/kit/UiModal.vue'
import UiDrawer from '@/components/kit/UiDrawer.vue'
import UiSwitch from '@/components/kit/UiSwitch.vue'
import UiBadge from '@/components/kit/UiBadge.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import { atividadesApi, trilhasApi, type Atividade, type ProgressoAluno, type Trilha } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { TURMA_KEY, tipoLabel } from '@/composables/turma'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'

const { turma, souProfessor } = inject(TURMA_KEY)!
const router = useRouter()
const { show } = useToast()
const confirmar = useConfirm()

const trilhas = ref<Trilha[]>([])
const carregando = ref(true)
const erro = ref('')
async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    trilhas.value = await trilhasApi.listar(turma.value.id)
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const ICONE = { material: 'book', tarefa: 'edit', prova: 'checkSquare' } as const
const linkPasso = (id: number) => `/turmas/${turma.value.id}/atividades/${id}`
const proximo = (t: Trilha) => t.passos.find((p) => !p.feito && p.liberado)
const pct = (t: Trilha) => (t.progresso?.total ? Math.round((t.progresso.feitos / t.progresso.total) * 100) : 0)

/* Certificado */
const emitindo = ref<number | null>(null)
async function verCertificado(t: Trilha) {
  emitindo.value = t.id
  try {
    const c = await trilhasApi.certificado(t.id)
    router.push(`/certificado/${c.codigo}`)
  } catch (e) {
    show(errorMessage(e), 'error')
  } finally {
    emitindo.value = null
  }
}

/* Editor (professor) */
const editando = ref(false)
const salvando = ref(false)
const atual = ref<Trilha | null>(null)
const form = reactive({ titulo: '', descricao: '', carga_horaria: '', sequencial: true, certificado: true, publicada: true, atividades: [] as number[] })
const erroForm = ref('')
const todas = ref<Atividade[]>([])
const porId = computed(() => new Map(todas.value.map((a) => [a.id, a])))
const disponiveis = computed(() => todas.value.filter((a) => !form.atividades.includes(a.id) && a.status !== 'arquivada'))

async function abrirEditor(t: Trilha | null) {
  atual.value = t
  Object.assign(form, {
    titulo: t?.titulo ?? '', descricao: t?.descricao ?? '', carga_horaria: t?.carga_horaria ?? '',
    sequencial: t?.sequencial ?? true, certificado: t?.certificado ?? true, publicada: t?.publicada ?? true,
    atividades: t?.passos.map((p) => p.atividade) ?? [],
  })
  erroForm.value = ''
  editando.value = true
  if (!todas.value.length) {
    try { todas.value = await atividadesApi.listar({ turma: turma.value.id }) } catch (e) { erroForm.value = errorMessage(e) }
  }
}
function mover(i: number, d: -1 | 1) {
  const j = i + d
  if (j < 0 || j >= form.atividades.length) return
  const l = form.atividades
  ;[l[i], l[j]] = [l[j], l[i]]
}
async function salvar() {
  erroForm.value = !form.titulo.trim() ? 'Dê um nome para a trilha.' : !form.atividades.length ? 'Escolha pelo menos uma atividade.' : ''
  if (erroForm.value) return
  salvando.value = true
  try {
    const dados = { ...form, titulo: form.titulo.trim(), turma: turma.value.id }
    const t = atual.value ? await trilhasApi.atualizar(atual.value.id, dados) : await trilhasApi.criar(dados)
    const i = trilhas.value.findIndex((x) => x.id === t.id)
    if (i >= 0) trilhas.value[i] = t
    else trilhas.value.push(t)
    editando.value = false
    show(atual.value ? 'Trilha salva.' : 'Trilha criada.')
  } catch (e) {
    erroForm.value = errorMessage(e)
  } finally {
    salvando.value = false
  }
}
async function apagar(t: Trilha) {
  if (!(await confirmar({ title: `Apagar a trilha “${t.titulo}”?`, text: 'As atividades continuam na turma. Os certificados já emitidos deixam de valer.', confirmLabel: 'Apagar trilha', danger: true }))) return
  try {
    await trilhasApi.apagar(t.id)
    trilhas.value = trilhas.value.filter((x) => x.id !== t.id)
    show('Trilha apagada.')
  } catch (e) {
    show(errorMessage(e), 'error')
  }
}

/* Progresso por aluno (professor) */
const vendo = ref<Trilha | null>(null)
const linhas = ref<ProgressoAluno[] | null>(null)
async function verProgresso(t: Trilha) {
  vendo.value = t
  linhas.value = null
  try {
    linhas.value = (await trilhasApi.progresso(t.id)).sort((a, b) => b.feitas.length - a.feitas.length)
  } catch (e) {
    show(errorMessage(e), 'error')
  }
}
const abertoProgresso = computed({ get: () => !!vendo.value, set: (v) => { if (!v) vendo.value = null } })
</script>

<template>
  <section class="tr">
    <header class="tr-cab">
      <div>
        <h2 class="tr-titulo">Trilhas</h2>
        <p class="muted">{{ souProfessor ? 'Junte atividades num caminho, passo a passo. Quem chegar ao fim ganha um certificado.' : 'Caminhos passo a passo. Termine todos os passos para ganhar o certificado.' }}</p>
      </div>
      <UiButton v-if="souProfessor" label="Nova trilha" icon="plus" variant="primary" @click="abrirEditor(null)" />
    </header>

    <ApiStatus :error="erro" @retry="carregar" />
    <div v-if="carregando" class="tr-lista"><SkeletonBlock v-for="i in 2" :key="i" height="14rem" /></div>
    <EmptyState
      v-else-if="!trilhas.length && !erro" icon="flag"
      :title="souProfessor ? 'Nenhuma trilha ainda' : 'Nenhuma trilha nesta turma'"
      :text="souProfessor ? 'Uma trilha junta materiais, tarefas e provas em ordem, como um cursinho. O aluno libera o próximo passo ao terminar o anterior.' : 'Quando o professor montar uma trilha, ela aparece aqui.'"
    >
      <UiButton v-if="souProfessor" label="Montar a primeira trilha" icon="plus" variant="primary" @click="abrirEditor(null)" />
    </EmptyState>

    <ul v-else role="list" class="tr-lista">
      <li v-for="t in trilhas" :key="t.id" class="trilha painel-caixa">
        <div class="trilha-info">
          <p class="label muted">
            <span>{{ t.passos.length }} {{ t.passos.length === 1 ? 'passo' : 'passos' }}</span>
            <span v-if="t.carga_horaria">{{ t.carga_horaria }}</span>
            <span v-if="t.certificado">Com certificado</span>
          </p>
          <h3 class="trilha-nome">{{ t.titulo }}</h3>
          <p v-if="t.descricao" class="trilha-desc">{{ t.descricao }}</p>

          <template v-if="t.progresso">
            <div class="barra" role="progressbar" :aria-valuenow="pct(t)" aria-valuemin="0" aria-valuemax="100" :aria-label="`Progresso em ${t.titulo}`">
              <span :style="{ inlineSize: `${pct(t)}%` }" />
            </div>
            <p class="num barra-texto"><strong>{{ t.progresso.feitos }}</strong> de {{ t.progresso.total }} passos · {{ pct(t) }}%</p>
            <div class="trilha-acoes">
              <UiButton v-if="t.progresso.concluida && t.certificado" label="Ver certificado" icon="award" variant="primary" :loading="emitindo === t.id" @click="verCertificado(t)" />
              <UiButton v-else-if="proximo(t)" :label="t.progresso.feitos ? 'Continuar' : 'Começar'" icon-right="arrowRight" variant="primary" :to="linkPasso(proximo(t)!.atividade)" />
              <UiBadge v-if="t.progresso.concluida" label="Trilha concluída" tone="success" dot />
            </div>
          </template>
          <template v-else-if="t.progresso_turma">
            <p class="num barra-texto"><strong>{{ t.progresso_turma.concluiram }}</strong> de {{ t.progresso_turma.alunos }} alunos concluíram</p>
            <div class="trilha-acoes">
              <UiButton label="Progresso" icon="chart" size="sm" @click="verProgresso(t)" />
              <UiButton label="Editar" icon="edit" size="sm" @click="abrirEditor(t)" />
              <UiButton label="Apagar trilha" icon="trash" size="sm" variant="ghost" icon-only @click="apagar(t)" />
              <UiBadge v-if="!t.publicada" label="Rascunho" tone="neutral" />
            </div>
          </template>
        </div>

        <ol class="passos">
          <li v-for="(p, i) in t.passos" :key="p.atividade" class="passo" :data-feito="p.feito || undefined" :data-bloqueado="p.liberado === false || undefined" :data-proximo="proximo(t)?.atividade === p.atividade || undefined">
            <span class="passo-marca" aria-hidden="true">
              <AppIcon v-if="p.feito" name="check" />
              <AppIcon v-else-if="p.liberado === false" name="lock" />
              <template v-else>{{ i + 1 }}</template>
            </span>
            <component :is="p.liberado === false ? 'span' : RouterLink" :to="p.liberado === false ? undefined : linkPasso(p.atividade)" class="passo-texto">
              <strong>{{ p.titulo }}</strong>
              <span class="muted"><AppIcon :name="ICONE[p.tipo]" /> {{ tipoLabel[p.tipo] }}<template v-if="p.tempo_estimado"> · {{ p.tempo_estimado }}</template><template v-if="p.liberado === false"> · termine o passo anterior</template><template v-if="p.status !== 'publicada' && souProfessor"> · {{ p.status === 'rascunho' ? 'rascunho' : 'arquivada' }}</template></span>
            </component>
          </li>
        </ol>
      </li>
    </ul>

    <UiModal v-model="editando" :title="atual ? 'Editar trilha' : 'Nova trilha'" description="Escolha as atividades e coloque na ordem em que o aluno deve fazer." size="lg">
      <form id="form-trilha" class="ed" novalidate @submit.prevent="salvar">
        <div class="form-grid">
          <div class="ui-field">
            <label class="ui-label" for="tr-nome">Nome</label>
            <input id="tr-nome" v-model="form.titulo" class="ui-input" maxlength="160" placeholder="Ex.: Fundamentos de lógica" />
          </div>
          <div class="ui-field">
            <label class="ui-label" for="tr-carga">Carga horária</label>
            <input id="tr-carga" v-model="form.carga_horaria" class="ui-input" maxlength="40" placeholder="Ex.: 10 horas" />
            <p class="ui-hint">Aparece no certificado.</p>
          </div>
        </div>
        <div class="ui-field">
          <label class="ui-label" for="tr-desc">Descrição</label>
          <textarea id="tr-desc" v-model="form.descricao" class="ui-textarea" rows="2" placeholder="O que o aluno aprende ao terminar." />
        </div>
        <div class="ed-chaves">
          <UiSwitch v-model="form.sequencial" label="Liberar um passo por vez" description="O próximo só abre quando o anterior estiver feito." />
          <UiSwitch v-model="form.certificado" label="Dar certificado" description="Com código para qualquer pessoa conferir." />
          <UiSwitch v-model="form.publicada" label="Visível para os alunos" />
        </div>

        <div class="ed-colunas">
          <div class="ed-col">
            <p class="label muted">Passos da trilha · {{ form.atividades.length }}</p>
            <p v-if="!form.atividades.length" class="ed-vazio">Clique numa atividade ao lado para pôr aqui.</p>
            <ol v-else class="ed-lista">
              <li v-for="(id, i) in form.atividades" :key="id" class="ed-item">
                <span class="ed-num num">{{ i + 1 }}</span>
                <span class="ed-nome">{{ porId.get(id)?.titulo ?? `Atividade ${id}` }}<small class="muted">{{ porId.get(id) ? tipoLabel[porId.get(id)!.tipo] : '' }}</small></span>
                <button type="button" class="ed-bt" :disabled="i === 0" :aria-label="`Subir ${porId.get(id)?.titulo}`" @click="mover(i, -1)"><AppIcon name="arrowUp" /></button>
                <button type="button" class="ed-bt" :disabled="i === form.atividades.length - 1" :aria-label="`Descer ${porId.get(id)?.titulo}`" @click="mover(i, 1)"><AppIcon name="arrowDown" /></button>
                <button type="button" class="ed-bt" :aria-label="`Tirar ${porId.get(id)?.titulo}`" @click="form.atividades.splice(i, 1)"><AppIcon name="x" /></button>
              </li>
            </ol>
          </div>
          <div class="ed-col">
            <p class="label muted">Atividades da turma</p>
            <ul class="ed-lista ed-disp">
              <li v-for="a in disponiveis" :key="a.id">
                <button type="button" class="ed-add" @click="form.atividades.push(a.id)">
                  <AppIcon name="plus" /><span class="ed-nome">{{ a.titulo }}<small class="muted">{{ tipoLabel[a.tipo] }}{{ a.status === 'rascunho' ? ' · rascunho' : '' }}</small></span>
                </button>
              </li>
              <li v-if="!disponiveis.length" class="ed-vazio">Todas já estão na trilha.</li>
            </ul>
          </div>
        </div>
        <p v-if="erroForm" class="ui-error" role="alert">{{ erroForm }}</p>
      </form>
      <template #footer>
        <UiButton label="Cancelar" @click="editando = false" />
        <UiButton :label="atual ? 'Salvar trilha' : 'Criar trilha'" variant="primary" :loading="salvando" @click="salvar" />
      </template>
    </UiModal>

    <UiDrawer v-model="abertoProgresso" :title="vendo ? `Progresso · ${vendo.titulo}` : 'Progresso'" size="lg">
      <SkeletonBlock v-if="!linhas" height="12rem" />
      <p v-else-if="!linhas.length" class="muted">A turma ainda não tem alunos.</p>
      <ul v-else role="list" class="prog">
        <li v-for="l in linhas" :key="l.aluno.id" class="prog-linha">
          <UserAvatar :name="l.aluno.nome" :foto="l.aluno.foto" size="sm" />
          <span class="prog-nome">{{ l.aluno.nome }}</span>
          <span class="prog-pontos" :aria-label="`${l.feitas.length} de ${l.total} passos`">
            <i v-for="p in vendo?.passos ?? []" :key="p.atividade" :data-feito="l.feitas.includes(p.atividade) || undefined" :title="p.titulo" />
          </span>
          <span class="num muted">{{ l.feitas.length }}/{{ l.total }}</span>
        </li>
      </ul>
    </UiDrawer>
  </section>
</template>

<style scoped>
@layer components {
  .tr { display: grid; gap: var(--space-6); min-inline-size: 0; }
  .tr-cab { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: var(--space-4); }
  .tr-titulo { font-size: var(--text-xl); letter-spacing: -0.03em; }
  .tr-lista { display: grid; gap: var(--space-4); }
  .trilha { display: grid; gap: var(--space-6); padding: var(--space-6); }
  @media (width >= 60rem) { .trilha { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); } }
  .trilha-info { display: grid; align-content: start; gap: var(--space-3); min-inline-size: 0; }
  .trilha-info > .label { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-3); }
  .trilha-info > .label span + span::before { content: "·"; margin-inline-end: var(--space-3); }
  .trilha-nome { font-size: var(--text-xl); letter-spacing: -0.03em; line-height: 1.1; }
  .trilha-desc { color: var(--color-text-muted); max-inline-size: 52ch; }
  .barra { block-size: 0.5rem; border-radius: var(--radius-full); background: var(--color-surface-2); overflow: hidden; }
  .barra span { display: block; block-size: 100%; border-radius: inherit; background: var(--color-accent); transition: inline-size var(--dur-slow) var(--ease-soft); }
  .barra-texto { color: var(--color-text-muted); font-size: var(--text-sm); }
  .barra-texto strong { color: var(--color-text); }
  .trilha-acoes { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin-block-start: var(--space-1); }

  .passos { display: grid; counter-reset: p; }
  .passo { position: relative; display: grid; grid-template-columns: 2.25rem minmax(0, 1fr); gap: var(--space-3); padding-block-end: var(--space-4); }
  .passo:not(:last-child)::before { content: ""; position: absolute; inset: 2.25rem auto 0 calc(1.125rem - 1px); inline-size: 2px; background: var(--color-line); }
  .passo[data-feito]:not(:last-child)::before { background: var(--color-accent); }
  .passo-marca {
    position: relative; display: grid; place-items: center; inline-size: 2.25rem; aspect-ratio: 1; border: 2px solid var(--color-line);
    border-radius: var(--radius-full); background: var(--color-surface); font: 700 var(--text-sm) / 1 var(--font-mono); color: var(--color-text-muted);
  }
  .passo[data-feito] .passo-marca { border-color: var(--color-accent); background: var(--color-accent); color: var(--color-on-accent); }
  .passo[data-proximo] .passo-marca { border-color: var(--color-accent); color: var(--color-accent-text); }
  .passo[data-bloqueado] { opacity: 0.6; }
  .passo-texto { display: grid; gap: 2px; padding-block-start: 0.35rem; min-inline-size: 0; color: inherit; text-decoration: none; }
  .passo-texto strong { overflow-wrap: anywhere; }
  .passo-texto span { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem; font-size: var(--text-sm); }
  @media (hover: hover) { a.passo-texto:hover strong { color: var(--color-accent-text); text-decoration: underline; } }

  .ed { display: grid; gap: var(--space-4); }
  .ed-chaves { display: grid; gap: var(--space-3); padding: var(--space-4); background: var(--color-surface); border-radius: var(--radius-sm); }
  .ed-colunas { display: grid; gap: var(--space-4); }
  @media (width >= 48rem) { .ed-colunas { grid-template-columns: 1fr 1fr; } }
  .ed-col { display: grid; align-content: start; gap: var(--space-2); min-inline-size: 0; }
  .ed-lista { display: grid; gap: var(--space-1); }
  .ed-disp { max-block-size: 18rem; overflow-y: auto; }
  .ed-item { display: grid; grid-template-columns: 1.75rem minmax(0, 1fr) repeat(3, 2rem); align-items: center; gap: var(--space-1); padding: var(--space-2); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface-2); }
  .ed-num { color: var(--color-accent-text); font-weight: 700; text-align: center; }
  .ed-nome { display: grid; min-inline-size: 0; text-align: start; font-size: var(--text-sm); font-weight: 600; line-height: 1.3; }
  .ed-nome small { font-size: var(--text-xs); }
  .ed-bt { display: grid; place-items: center; block-size: 2rem; border-radius: var(--radius-sm); color: var(--color-text-muted); }
  .ed-bt:disabled { opacity: 0.3; }
  @media (hover: hover) { .ed-bt:not(:disabled):hover { background: var(--color-surface); color: var(--color-text); } }
  .ed-add { display: flex; align-items: center; gap: var(--space-2); inline-size: 100%; padding: var(--space-2); border: 1px dashed var(--color-line); border-radius: var(--radius-sm); color: var(--color-text); }
  @media (hover: hover) { .ed-add:hover { border-color: var(--color-accent); border-style: solid; } }
  .ed-vazio { padding: var(--space-4); border: 1px dashed var(--color-line); border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: var(--text-sm); text-align: center; }

  .prog { display: grid; gap: var(--space-2); }
  .prog-linha { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: center; gap: var(--space-3); padding-block: var(--space-2); border-block-end: var(--line); }
  .prog-nome { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .prog-pontos { display: flex; gap: 3px; }
  .prog-pontos i { inline-size: 0.7rem; block-size: 0.7rem; border-radius: 2px; background: var(--color-surface-2); border: 1px solid var(--color-line); }
  .prog-pontos i[data-feito] { background: var(--color-accent); border-color: var(--color-accent); }
}
</style>
