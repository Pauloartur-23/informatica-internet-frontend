<script setup lang="ts">
/** Página de uma atividade. Professor: conteúdo com gabarito e entregas. Aluno: lê, responde ou faz a prova. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UiBadge from '@/components/kit/UiBadge.vue'
import UiTabs from '@/components/kit/UiTabs.vue'
import UiDropdown from '@/components/kit/UiDropdown.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import BlocoView from '@/components/blocos/BlocoView.vue'
import AreaAluno from '@/components/atividades/AreaAluno.vue'
import ComentariosLista from '@/components/comentarios/ComentariosLista.vue'
import PainelEntregas from '@/components/atividades/PainelEntregas.vue'
import { aoVivoApi, atividadesApi, chamadasApi, turmasApi, type Atividade, type Turma } from '@/api/sala'
import { ApiError, errorMessage } from '@/api/errors'
import { numerarQuestoes } from '@/composables/blocos'
import { nomeAtividade, statusLabel, tipoLabel, turmaHue } from '@/composables/turma'
import { dateAndTime, number, relative } from '@/composables/format'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { foiLido, marcarLido, modoFoco } from '@/composables/leitura'

const props = defineProps<{ turmaId: number; atividadeId: number }>()
const router = useRouter()
const toast = useToast()
const confirmar = useConfirm()

const turma = ref<Turma | null>(null)
const atividade = ref<Atividade | null>(null)
const erro = ref('')
const naoAchou = ref(false)

async function carregar() {
  erro.value = ''
  naoAchou.value = false
  try {
    const [t, a] = await Promise.all([turmasApi.obter(props.turmaId), atividadesApi.obter(props.atividadeId)])
    turma.value = t
    atividade.value = a
    document.title = `${a.titulo} · ${t.nome}`
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) naoAchou.value = true
    else erro.value = errorMessage(e)
  }
}
watch(() => [props.turmaId, props.atividadeId], carregar, { immediate: true })
const recarregarAtividade = async () => {
  try {
    atividade.value = await atividadesApi.obter(props.atividadeId)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

const souProfessor = computed(() => turma.value?.papel === 'professor')

/* Modo foco (Esc sai) e progresso de leitura do material */
function sairDoFoco(e: KeyboardEvent) { if (e.key === 'Escape' && modoFoco.value) modoFoco.value = false }
onMounted(() => window.addEventListener('keydown', sairDoFoco))
onBeforeUnmount(() => { modoFoco.value = false; window.removeEventListener('keydown', sairDoFoco) })
const lido = computed(() => (atividade.value ? foiLido(atividade.value.id) : false))
function alternarLido() {
  if (!atividade.value) return
  marcarLido(atividade.value.id, !lido.value)
  if (!lido.value) toast.show('Marcado como não lido.', 'info')
}
const progresso = ref(0)
function medirLeitura() {
  const el = document.documentElement
  const total = el.scrollHeight - el.clientHeight
  progresso.value = total > 0 ? Math.min(1, el.scrollTop / total) : 1
  if (progresso.value > 0.97 && atividade.value?.tipo === 'material' && !souProfessor.value && !lido.value) marcarLido(atividade.value.id)
}
onMounted(() => window.addEventListener('scroll', medirLeitura, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', medirLeitura))
/* Quiz ao vivo: só com questões de múltipla escolha ou verdadeiro/falso. */
const temObjetivas = computed(() => (atividade.value?.blocos ?? []).some((b) => b.tipo === 'question' && ['multipla_escolha', 'verdadeiro_falso'].includes(String(b.dados.modo))))
const abrindoAoVivo = ref(false)
async function abrirAoVivo() {
  if (!atividade.value) return
  abrindoAoVivo.value = true
  try {
    const sessao = await aoVivoApi.abrir(atividade.value.id)
    router.push(`/aovivo/${sessao.id}`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    abrindoAoVivo.value = false
  }
}

/* Aula ao vivo: a chamada abre 15 minutos antes do horário e fica aberta enquanto o professor não encerrar */
const agoraMs = ref(Date.now())
let tic: number | undefined
onMounted(() => { tic = window.setInterval(() => (agoraMs.value = Date.now()), 15_000) })
onBeforeUnmount(() => window.clearInterval(tic))
const aula = computed(() => {
  const a = atividade.value
  if (a?.formato !== 'aula_ao_vivo' || !a.inicio_em) return null
  const ini = new Date(a.inicio_em).getTime()
  const fim = ini + (a.duracao ?? 50) * 60_000
  const abre = ini - 15 * 60_000
  return { ini, fim, aberta: agoraMs.value >= abre, passou: agoraMs.value > fim, quando: dateAndTime(a.inicio_em), rel: relative(a.inicio_em) }
})
const entrandoChamada = ref(false)
async function entrarNaChamada() {
  if (!atividade.value) return
  entrandoChamada.value = true
  try {
    let c = souProfessor.value ? null : (await chamadasApi.abertas(props.turmaId)).find((x) => x.atividade === atividade.value!.id) ?? null
    if (souProfessor.value) c = await chamadasApi.abrir({ atividade: atividade.value.id })
    if (!c) {
      toast.show('O professor ainda não abriu a chamada. Você recebe um aviso quando começar.', 'info')
      return
    }
    router.push(`/chamada/${c.id}`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    entrandoChamada.value = false
  }
}

/* Adicionar o prazo ao Google Agenda (evento de 30 minutos terminando no prazo) */
const linkAgenda = computed(() => {
  const a = atividade.value
  if (!a?.prazo && !a?.inicio_em) return ''
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const aoVivo = a.formato === 'aula_ao_vivo' && a.inicio_em
  const ini = aoVivo ? new Date(a.inicio_em!) : new Date(+new Date(a.prazo!) - 30 * 60_000)
  const fim = aoVivo ? new Date(+ini + (a.duracao ?? 50) * 60_000) : new Date(a.prazo!)
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `${nomeAtividade(a)}: ${a.titulo}`, dates: `${fmt(ini)}/${fmt(fim)}`, details: `${aoVivo ? 'Videochamada' : 'Prazo'} na Sala: ${location.origin}/turmas/${a.turma}/atividades/${a.id}` })
  return `https://calendar.google.com/calendar/render?${q}`
})

const numeros = computed(() => numerarQuestoes(atividade.value?.blocos ?? []))
const aba = ref('conteudo')
const abas = computed(() => [{ id: 'conteudo', label: 'Conteúdo' }, { id: 'entregas', label: 'Entregas' }])

const sumario = computed(() => (atividade.value?.blocos ?? [])
  .filter((b) => b.tipo === 'heading' && b.id && String((b.dados as Record<string, unknown>).content ?? '').trim())
  .map((b) => ({ id: b.id!, texto: String((b.dados as Record<string, unknown>).content), nivel: Number((b.dados as Record<string, unknown>).level) === 3 ? 3 : 2 })))
function irSecao(id: number) {
  document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const prazoInfo = computed(() => {
  const p = atividade.value?.prazo
  if (!p) return null
  const passou = new Date(p).getTime() < Date.now()
  return { texto: `${passou ? 'Fechou' : 'Até'} ${dateAndTime(p)}`, rel: relative(p), passou }
})

async function publicar() {
  if (!atividade.value) return
  try {
    atividade.value = await atividadesApi.atualizar(atividade.value.id, { status: 'publicada' })
    toast.show('Publicada para a turma.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
async function duplicar() {
  if (!atividade.value) return
  try {
    const c = await atividadesApi.duplicar(atividade.value.id)
    toast.show('Cópia criada como rascunho.')
    router.push(`/turmas/${props.turmaId}/atividades/${c.id}/editar`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
async function apagar() {
  if (!atividade.value) return
  const ok = await confirmar({ title: 'Apagar esta atividade?', text: 'As entregas dos alunos também somem. Não dá para desfazer.', confirmLabel: 'Apagar', danger: true })
  if (!ok) return
  try {
    await atividadesApi.apagar(atividade.value.id)
    toast.show('Atividade apagada.')
    router.replace(`/turmas/${props.turmaId}/atividades`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
async function arquivar() {
  if (!atividade.value) return
  const novo = atividade.value.status === 'arquivada' ? 'publicada' : 'arquivada'
  try {
    atividade.value = await atividadesApi.atualizar(atividade.value.id, { status: novo })
    toast.show(novo === 'arquivada' ? 'Arquivada. Os alunos não veem mais.' : 'Voltou para a turma.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
const menu = computed(() => [
  { label: 'Duplicar', icon: 'copy' as const, action: duplicar },
  { label: atividade.value?.status === 'arquivada' ? 'Desarquivar' : 'Arquivar', icon: 'archive' as const, action: arquivar },
  { label: 'Apagar', icon: 'trash' as const, action: apagar, danger: true },
])
</script>

<template>
  <EmptyState v-if="naoAchou" icon="fileText" title="Atividade não encontrada" text="Ela pode ter sido apagada ou ainda não foi publicada.">
    <UiButton label="Voltar para a turma" :to="`/turmas/${turmaId}/atividades`" variant="primary" />
  </EmptyState>

  <article v-else class="atividade-page tema-turma" :style="turma ? { '--h': turmaHue(turma) } : undefined">
    <ApiStatus :error="erro" @retry="carregar" />
    <SkeletonBlock v-if="!atividade" height="20rem" />

    <template v-else>
      <div v-if="atividade.tipo === 'material' && !souProfessor" class="barra-leitura" aria-hidden="true"><span :style="{ transform: `scaleX(${progresso})` }" /></div>
      <header class="cabeca" :data-tipo="atividade.tipo">
        <div v-if="atividade.capa" class="capa-atividade"><img :src="atividade.capa" alt="" /></div>
        <RouterLink :to="`/turmas/${turmaId}/atividades`" class="voltar"><AppIcon name="arrowLeft" /> {{ turma?.nome }}</RouterLink>
        <div class="titulo-linha">
          <div class="titulo-bloco">
            <p class="label eyebrow">
              <span class="tipo">{{ nomeAtividade(atividade) }}</span>
              <span v-if="atividade.topico">{{ atividade.topico }}</span>
              <span v-if="atividade.autor_nome">{{ atividade.autor_nome }}</span>
            </p>
            <h1 class="titulo">{{ atividade.titulo }}</h1>
          </div>
          <div v-if="!souProfessor" class="acoes">
            <UiBadge v-if="atividade.tipo === 'material' && lido" label="Lido" tone="accent" dot />
            <UiButton v-if="linkAgenda" label="Pôr na agenda" icon="calendar" variant="ghost" :href="linkAgenda" target="_blank" rel="noopener" />
            <UiButton :label="modoFoco ? 'Sair do modo foco (Esc)' : 'Modo foco'" :icon="modoFoco ? 'minimize' : 'maximize'" variant="ghost" @click="modoFoco = !modoFoco" />
          </div>
          <div v-if="souProfessor" class="acoes">
            <UiBadge v-if="atividade.status !== 'publicada'" :label="statusLabel[atividade.status]" tone="warning" />
            <UiButton v-if="atividade.status === 'rascunho'" label="Publicar" icon="send" variant="primary" @click="publicar" />
            <UiButton v-if="temObjetivas" :label="atividade.formato === 'prova_ao_vivo' ? 'Começar ao vivo' : 'Quiz ao vivo'" icon="play" :variant="atividade.formato === 'prova_ao_vivo' && atividade.status === 'publicada' ? 'primary' : 'secondary'" :loading="abrindoAoVivo" @click="abrirAoVivo" />
            <UiButton label="Editar" icon="edit" :to="`/turmas/${turmaId}/atividades/${atividade.id}/editar`" />
            <UiDropdown label="Mais ações" icon="more" icon-only :items="menu" />
          </div>
        </div>

        <dl v-if="atividade.tipo !== 'material'" class="fatos so-estreito">
          <div v-if="prazoInfo" :data-passou="prazoInfo.passou || undefined"><dt class="label muted">Prazo</dt><dd>{{ prazoInfo.texto }}</dd></div>
          <div v-if="atividade.pontos"><dt class="label muted">Vale</dt><dd>{{ number(Number(atividade.pontos)) }} pts</dd></div>
          <div v-if="atividade.total_questoes"><dt class="label muted">Questões</dt><dd>{{ atividade.total_questoes }}</dd></div>
          <div v-if="atividade.tempo_limite"><dt class="label muted">Tempo</dt><dd>{{ atividade.tempo_limite }} min</dd></div>
          <div v-if="atividade.tentativas > 1 || atividade.tipo === 'prova'"><dt class="label muted">Tentativas</dt><dd>{{ atividade.tentativas }}</dd></div>
        </dl>
        <p v-if="atividade.descricao" class="descricao">{{ atividade.descricao }}</p>

        <section v-if="aula" class="aula-ao-vivo" :data-aberta="(aula.aberta && !aula.passou) || undefined">
          <span class="aula-ico" aria-hidden="true"><AppIcon name="video" /></span>
          <div class="aula-txt">
            <p class="aula-rot">Aula ao vivo · {{ atividade.duracao ?? 50 }} min</p>
            <strong>{{ aula.quando }}</strong>
            <span>{{ aula.passou ? 'Já aconteceu.' : aula.aberta ? 'A sala está aberta.' : `Começa ${aula.rel}. A sala abre 15 minutos antes.` }}</span>
          </div>
          <UiButton
            :label="souProfessor ? 'Abrir a chamada' : 'Entrar na chamada'" icon="arrowRight"
            :variant="aula.aberta && !aula.passou ? 'primary' : 'secondary'" :disabled="!souProfessor && !aula.aberta" :loading="entrandoChamada" @click="entrarNaChamada"
          />
        </section>
        <section v-if="atividade.formato === 'prova_ao_vivo' && !souProfessor" class="aula-ao-vivo">
          <span class="aula-ico" aria-hidden="true"><AppIcon name="zap" /></span>
          <div class="aula-txt">
            <p class="aula-rot">Prova ao vivo</p>
            <strong>Acontece na aula, todos juntos</strong>
            <span>O professor mostra as perguntas na tela e você responde pelo celular. Quando começar, aparece um aviso no topo da turma.</span>
          </div>
        </section>
      </header>

      <div class="miolo">
        <div class="principal">
      <!-- Professor -->
      <template v-if="souProfessor">
        <UiTabs v-if="atividade.tipo !== 'material'" v-model="aba" :tabs="abas" label="Visões da atividade" />
        <PainelEntregas v-if="aba === 'entregas' && atividade.tipo !== 'material'" :atividade="atividade" @atualizada="(p) => Object.assign(atividade!, p)" />
        <div v-else class="conteudo">
          <p v-if="atividade.tipo === 'prova'" class="nota-sigilo"><AppIcon name="eye" /> Você está vendo o gabarito. Os alunos só veem as questões quando começam, e o gabarito depois do resultado.</p>
          <BlocoView v-for="b in atividade.blocos" :key="b.id" :bloco="b" :numero="numeros.get(b.id!)" />
          <EmptyState v-if="!atividade.blocos.length" icon="layers" title="Sem conteúdo ainda" compact>
            <UiButton label="Editar" icon="edit" :to="`/turmas/${turmaId}/atividades/${atividade.id}/editar`" />
          </EmptyState>
        </div>
      </template>

      <!-- Aluno -->
      <div v-else-if="atividade.tipo === 'material'" class="conteudo">
        <BlocoView v-for="b in atividade.blocos" :key="b.id" :bloco="b" :numero="numeros.get(b.id!)" respondendo />
        <div class="fim-leitura" :data-lido="lido || undefined">
          <AppIcon :name="lido ? 'checkCircle' : 'book'" />
          <p>{{ lido ? 'Você terminou este material.' : 'Chegou ao fim? Marque para lembrar o que já estudou.' }}</p>
          <UiButton :label="lido ? 'Marcar como não lido' : 'Terminei de ler'" :icon="lido ? undefined : 'check'" :variant="lido ? 'ghost' : 'primary'" size="sm" @click="alternarLido" />
        </div>
      </div>
      <AreaAluno v-else-if="atividade.formato !== 'prova_ao_vivo'" :atividade="atividade" @recarregar="recarregarAtividade" />

      <section v-if="atividade.status === 'publicada' && aba === 'conteudo'" class="conversas">
        <div class="conversa">
          <h2 class="conversa-tit"><AppIcon name="users" /> Comentários da turma</h2>
          <ComentariosLista :alvo="{ atividade: atividade.id }" :sou-professor="souProfessor" placeholder="Pergunte ou comente para a turma toda…" />
        </div>
        <div v-if="!souProfessor" class="conversa">
          <h2 class="conversa-tit"><AppIcon name="lock" /> Só com o professor</h2>
          <ComentariosLista :alvo="{ atividade: atividade.id, particular: true }" placeholder="Mensagem que só o professor vê…" />
        </div>
      </section>
        </div>
      <aside v-if="atividade.tipo !== 'material' || sumario.length" class="lado">
        <section v-if="atividade.tipo !== 'material'" class="lado-cartao">
          <p class="label lado-tit">Sobre a {{ tipoLabel[atividade.tipo].toLowerCase() }}</p>
          <dl class="lado-fatos">
            <div v-if="prazoInfo" :data-passou="prazoInfo.passou || undefined"><dt><AppIcon name="calendar" /> Prazo</dt><dd>{{ prazoInfo.texto }}<small>{{ prazoInfo.rel }}</small></dd></div>
            <div v-if="atividade.pontos"><dt><AppIcon name="star" /> Vale</dt><dd>{{ number(Number(atividade.pontos)) }} pontos</dd></div>
            <div v-if="atividade.total_questoes"><dt><AppIcon name="help" /> Questões</dt><dd>{{ atividade.total_questoes }}</dd></div>
            <div v-if="atividade.tempo_limite"><dt><AppIcon name="clock" /> Tempo</dt><dd>{{ atividade.tempo_limite }} minutos</dd></div>
            <div v-if="atividade.tentativas > 1 || atividade.tipo === 'prova'"><dt><AppIcon name="repeat" /> Tentativas</dt><dd>{{ atividade.tentativas }}</dd></div>
            <div v-if="atividade.autor_nome"><dt><AppIcon name="user" /> Professor</dt><dd>{{ atividade.autor_nome }}</dd></div>
          </dl>
        </section>
        <nav v-if="sumario.length" class="lado-cartao sumario" aria-label="Nesta página">
          <p class="label lado-tit">Nesta página</p>
          <ol role="list">
            <li v-for="h in sumario" :key="h.id" :data-nivel="h.nivel"><a :href="`#sec-${h.id}`" @click.prevent="irSecao(h.id)">{{ h.texto }}</a></li>
          </ol>
        </nav>
      </aside>
      </div>
    </template>
  </article>
</template>

<style scoped>
@layer components {
  .conversas { display: grid; gap: var(--space-4); margin-block-start: var(--space-8); }
  .conversa { display: grid; gap: var(--space-3); padding: var(--space-4) var(--space-6); border: var(--line); border-radius: var(--radius-sm); }
  .conversa-tit { display: flex; align-items: center; gap: var(--space-2); font-size: var(--text-md); }
  .barra-leitura { position: fixed; inset: 0 0 auto; z-index: 40; block-size: 3px; pointer-events: none; }
  .barra-leitura span { display: block; block-size: 100%; background: var(--color-accent); transform-origin: left; transition: transform 80ms linear; }
  .fim-leitura { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; margin-block-start: var(--space-6); padding: var(--space-4) var(--space-5, 1.25rem); border: 1px dashed color-mix(in srgb, var(--color-accent) 50%, transparent); border-radius: var(--radius-sm); }
  .fim-leitura p { flex: 1 1 14rem; font-weight: 600; }
  .fim-leitura > :first-child { color: var(--color-accent-text); }
  .fim-leitura[data-lido] { border-style: solid; background: color-mix(in srgb, var(--color-accent) 7%, transparent); }
  .capa-atividade { overflow: hidden; aspect-ratio: 5 / 1; min-block-size: 8rem; border-radius: var(--radius-sm); background: var(--color-surface-2); }
  .capa-atividade img { inline-size: 100%; block-size: 100%; object-fit: cover; }
  .atividade-page { display: grid; gap: var(--space-8); max-inline-size: 78rem; }
  .miolo { display: grid; gap: var(--space-8); align-items: start; }
  .principal { display: grid; gap: var(--space-6); min-inline-size: 0; }
  .lado { display: grid; gap: var(--space-4); }
  .lado-cartao { display: grid; gap: var(--space-3); padding: var(--space-4) var(--space-6) var(--space-6); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .lado-tit { color: var(--color-text-muted); padding-block-start: var(--space-2); }
  .lado-fatos { display: grid; margin: 0; }
  .lado-fatos > div { display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); align-items: baseline; padding-block: var(--space-3); border-block-start: var(--line); }
  .lado-fatos > div:first-child { border-block-start: 0; }
  .lado-fatos dt { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font-size: var(--text-sm); }
  .lado-fatos dt :deep(svg) { inline-size: 1rem; color: var(--color-accent-text); }
  .lado-fatos dd { display: grid; margin: 0; justify-items: end; text-align: end; font-weight: 600; font-size: var(--text-sm); }
  .lado-fatos dd small { color: var(--color-text-muted); font-weight: 400; font-size: var(--text-xs); }
  .lado-fatos [data-passou] dd { color: var(--color-text-muted); text-decoration: line-through; }
  .sumario ol { display: grid; gap: 2px; }
  .sumario a { display: block; padding: var(--space-2) var(--space-3); border-inline-start: 2px solid var(--color-line); color: var(--color-text-muted); font-size: var(--text-sm); text-decoration: none; transition: color var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui); }
  .sumario [data-nivel="3"] a { padding-inline-start: var(--space-6); }
  @media (hover: hover) { .sumario a:hover { border-color: var(--color-accent); color: var(--color-text); } }
  @media (min-width: 75rem) {
    .miolo { grid-template-columns: minmax(0, 1fr) 19rem; }
    .lado { position: sticky; inset-block-start: calc(var(--topbar-h, 0px) + var(--space-6)); }
    .so-estreito { display: none; }
  }
  .voltar { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font-size: var(--text-sm); text-decoration: none; }
  .voltar:hover { color: var(--color-text); }
  .cabeca { display: grid; gap: var(--space-6); padding-block-end: var(--space-8); border-block-end: var(--line); }
  .titulo-linha { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: var(--space-4); }
  .titulo-bloco { display: grid; gap: var(--space-3); min-inline-size: 0; flex: 1 1 24rem; }
  .eyebrow { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); color: var(--color-text-muted); }
  .eyebrow span + span::before { content: "·"; margin-inline-end: var(--space-3); }
  .tipo { color: oklch(78% 0.12 var(--h, 255)); }
  .titulo { font-size: clamp(2rem, 1.4rem + 2.6vw, 3.4rem); letter-spacing: -0.045em; line-height: 0.95; text-wrap: balance; }
  .acoes { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
  .fatos { display: flex; flex-wrap: wrap; gap: var(--space-6) var(--space-10, 2.5rem); margin: 0; }
  .fatos div { display: grid; gap: var(--space-1); }
  .fatos dd { margin: 0; font-weight: 600; }
  .fatos [data-passou] dd { color: var(--color-text-muted); text-decoration: line-through; text-decoration-thickness: 1px; }
  .descricao { max-inline-size: var(--measure); color: var(--color-text-muted); white-space: pre-line; }
  .aula-ao-vivo { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-4); padding: var(--space-4) var(--space-5, 1.25rem); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .aula-ao-vivo[data-aberta] { border-color: var(--color-accent); }
  .aula-ico { display: grid; place-items: center; inline-size: 2.75rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: color-mix(in oklch, var(--color-accent) 16%, transparent); color: var(--color-accent-text); }
  .aula-txt { display: grid; gap: 2px; flex: 1; min-inline-size: 14rem; }
  .aula-txt span { color: var(--color-text-muted); font-size: var(--text-sm); }
  .aula-rot { margin: 0; color: var(--color-accent-text); font: 600 var(--text-xs) / 1.2 var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; }
  .conteudo { display: grid; gap: var(--space-6); }
  .nota-sigilo { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: color-mix(in oklch, var(--color-accent) 10%, transparent); color: var(--color-text-muted); font-size: var(--text-sm); }
}
</style>
