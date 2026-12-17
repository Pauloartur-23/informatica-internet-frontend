<script setup lang="ts">
/** Página da turma: capa com nome e código, abas (mural, atividades, pessoas, ajustes) e as abas em RouterView. */
import { computed, onBeforeUnmount, onMounted, provide, ref, watch, type Ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import TurmaCover from '@/components/turmas/TurmaCover.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import UiButton from '@/components/kit/UiButton.vue'
import CapaModal from '@/components/atividades/CapaModal.vue'
import { useToast } from '@/composables/useToast'
import { aoVivoApi, chamadasApi, turmasApi, type Chamada, type Turma } from '@/api/sala'
import { atualizarNaoLidas, naoLidasGrupo } from '@/composables/grupo'
import { ApiError, errorMessage } from '@/api/errors'
import { useTurmasStore } from '@/stores/turmas'
import { TURMA_KEY, turmaHue } from '@/composables/turma'

const props = defineProps<{ id: number }>()
const route = useRoute()
const router = useRouter()
const turmas = useTurmasStore()
const turma = ref<Turma | null>(null)
const erro = ref('')
const naoAchou = ref(false)
const toast = useToast()
const trocandoCapa = ref(false)
async function salvarCapa(capa: string) {
  if (!turma.value) return
  try {
    const t = await turmasApi.atualizar(turma.value.id, { capa })
    turma.value = t
    turmas.substituir(t)
    toast.show('Capa da turma atualizada.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

async function carregar() {
  erro.value = ''
  naoAchou.value = false
  turma.value = turmas.lista.find((t) => t.id === props.id) ?? null
  try {
    turma.value = await turmasApi.obter(props.id)
    turmas.substituir(turma.value)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) naoAchou.value = true
    else erro.value = errorMessage(e)
  }
}
watch(() => props.id, carregar, { immediate: true })

const souProfessor = computed(() => turma.value?.papel === 'professor')
const abas = computed(() => [
  { to: `/turmas/${props.id}`, label: 'Mural', name: 'turma' },
  { to: `/turmas/${props.id}/atividades`, label: 'Atividades', name: 'turma-atividades' },
  { to: `/turmas/${props.id}/grupo`, label: 'Grupo', name: 'turma-grupo', badge: naoLidasGrupo.value[props.id] ?? 0 },
  { to: `/turmas/${props.id}/trilhas`, label: 'Trilhas', name: 'turma-trilhas' },
  { to: `/turmas/${props.id}/notas`, label: 'Notas', name: 'turma-notas' },
  { to: `/turmas/${props.id}/pessoas`, label: 'Pessoas', name: 'turma-pessoas' },
  ...(souProfessor.value ? [{ to: `/turmas/${props.id}/ajustes`, label: 'Ajustes', name: 'turma-ajustes' }] : []),
])

/* Quiz ao vivo ou chamada aberta nesta turma: faixa para entrar, consultada de tempos em tempos. */
const aoVivo = ref<{ id: number; titulo: string } | null>(null)
const chamada = ref<Chamada | null>(null)
async function verAoVivo() {
  atualizarNaoLidas()
  try {
    const [q, c] = await Promise.all([aoVivoApi.abertas(props.id), chamadasApi.abertas(props.id)])
    aoVivo.value = q[0] ?? null
    chamada.value = c[0] ?? null
  } catch { /* silencioso */ }
}
const abrindoChamada = ref(false)
async function iniciarChamada() {
  abrindoChamada.value = true
  try {
    const c = await chamadasApi.abrir({ turma: props.id })
    router.push(`/chamada/${c.id}`)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    abrindoChamada.value = false
  }
}
let espiar: number | undefined
onMounted(() => { espiar = window.setInterval(() => { if (!document.hidden) verAoVivo() }, 8000) })
onBeforeUnmount(() => clearInterval(espiar))
watch(() => props.id, verAoVivo, { immediate: true })

provide(TURMA_KEY, {
  turma: turma as Ref<Turma>,
  souProfessor,
  atualizar: (t: Turma) => {
    turma.value = t
    turmas.substituir(t)
  },
})
</script>

<template>
  <EmptyState v-if="naoAchou" icon="key" title="Turma não encontrada" text="Ela pode ter sido apagada, ou você não participa dela.">
    <UiButton label="Voltar para minhas turmas" to="/turmas" variant="primary" />
  </EmptyState>

  <div v-else class="turma-page tema-turma" :style="turma ? { '--h': turmaHue(turma) } : undefined">
    <ApiStatus :error="erro" @retry="carregar" />

    <SkeletonBlock v-if="!turma" height="16rem" />
    <header v-else class="banner" :style="{ '--h': turmaHue(turma) }">
      <TurmaCover :turma="turma" size="banner" priority class="banner-cover" />
      <div class="banner-text">
        <p class="label banner-meta">
          <span v-if="turma.materia">{{ turma.materia }}</span>
          <span>{{ souProfessor ? 'Você dá aula' : `Prof. ${turma.dono_nome || '—'}` }}</span>
          <span>{{ turma.total_alunos }} {{ turma.total_alunos === 1 ? 'aluno' : 'alunos' }}</span>
        </p>
        <h1 class="banner-title">{{ turma.nome }}</h1>
        <p v-if="turma.descricao" class="banner-desc">{{ turma.descricao }}</p>
      </div>
      <button v-if="souProfessor" type="button" class="trocar-capa" @click="trocandoCapa = true"><AppIcon name="image" /> Trocar capa</button>
    </header>
    <CapaModal v-if="turma" v-model="trocandoCapa" :capa="turma.capa" titulo="Capa da turma" @update:capa="salvarCapa" />

    <RouterLink v-if="aoVivo" :to="`/aovivo/${aoVivo.id}`" class="ao-vivo">
      <span class="ao-vivo-pulso" aria-hidden="true" />
      <span class="ao-vivo-texto"><strong>Quiz ao vivo agora</strong><span>{{ aoVivo.titulo }}</span></span>
      <span class="ao-vivo-cta">{{ souProfessor ? 'Abrir telão' : 'Entrar no quiz' }} <AppIcon name="arrowRight" /></span>
    </RouterLink>

    <RouterLink v-if="chamada" :to="`/chamada/${chamada.id}`" class="ao-vivo ao-vivo--chamada">
      <span class="ao-vivo-pulso" aria-hidden="true" />
      <span class="ao-vivo-texto"><strong>Chamada acontecendo</strong><span>{{ chamada.titulo }} · {{ chamada.pessoas }} {{ chamada.pessoas === 1 ? 'pessoa' : 'pessoas' }}</span></span>
      <span class="ao-vivo-cta">Entrar <AppIcon name="arrowRight" /></span>
    </RouterLink>

    <nav v-if="turma" class="abas" aria-label="Seções da turma">
      <RouterLink
        v-for="a in abas"
        :key="a.to"
        :to="a.to"
        class="aba"
        :aria-current="route.name === a.name ? 'page' : undefined"
      >{{ a.label }}<span v-if="'badge' in a && a.badge" class="aba-badge" :aria-label="`${a.badge} não lidas`">{{ a.badge > 99 ? '99+' : a.badge }}</span></RouterLink>
      <button v-if="souProfessor && !chamada" type="button" class="aba aba-chamada" :disabled="abrindoChamada" @click="iniciarChamada">
        <AppIcon name="video" /> {{ abrindoChamada ? 'Abrindo…' : 'Iniciar chamada' }}
      </button>
    </nav>

    <RouterView v-if="turma" />
  </div>
</template>

<style scoped>
@layer components {
  .ao-vivo {
    display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-4); border-radius: var(--radius-sm);
    background: var(--color-accent); color: var(--color-on-accent); text-decoration: none;
  }
  .ao-vivo-pulso { flex: none; inline-size: 0.7rem; aspect-ratio: 1; border-radius: var(--radius-full); background: currentColor; }
  @media (prefers-reduced-motion: no-preference) { .ao-vivo-pulso { animation: ao-vivo 1.3s ease-in-out infinite; } @keyframes ao-vivo { 50% { opacity: 0.3; } } }
  .ao-vivo-texto { display: grid; flex: 1; min-inline-size: 0; }
  .ao-vivo-texto span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; opacity: 0.85; font-size: var(--text-sm); }
  .ao-vivo-cta { display: inline-flex; align-items: center; gap: var(--space-2); font-weight: 700; white-space: nowrap; }
  .turma-page { display: grid; gap: var(--space-6); min-inline-size: 0; }
  .turma-page > * { min-inline-size: 0; }
  .banner {
    position: relative; display: grid; overflow: hidden; min-block-size: clamp(11rem, 22vw, 17rem);
    border-radius: var(--radius-sm); color: oklch(97% 0.01 var(--h));
  }
  .trocar-capa {
    position: absolute; inset: var(--space-3) var(--space-3) auto auto; display: inline-flex; align-items: center; gap: var(--space-2);
    padding: var(--space-2) var(--space-3); border: 1px solid oklch(100% 0 0 / 0.35); border-radius: var(--radius-sm);
    background: oklch(15% 0.03 var(--h) / 0.55); backdrop-filter: blur(6px); color: oklch(98% 0.01 var(--h)); font-size: var(--text-sm); font-weight: 600;
    opacity: 0.85; transition: opacity var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui);
  }
  @media (hover: hover) { .trocar-capa:hover { opacity: 1; background: var(--color-accent); border-color: var(--color-accent); } }
  .banner-cover { position: absolute; inset: 0; }
  .banner-text {
    position: relative; display: grid; align-content: end; gap: var(--space-2); padding: var(--space-4) var(--space-6);
    background: linear-gradient(0deg, oklch(14% 0.03 var(--h) / 0.85), transparent 75%);
  }
  .banner-meta { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-3); color: oklch(88% 0.05 var(--h)); }
  .banner-meta span + span::before { content: "·"; margin-inline-end: var(--space-3); }
  .banner-title { max-inline-size: 22ch; font-size: clamp(1.6rem, 1rem + 2.6vw, 3rem); letter-spacing: -0.04em; line-height: 1; text-wrap: balance; }
  .banner-desc { display: -webkit-box; overflow: hidden; -webkit-line-clamp: 2; -webkit-box-orient: vertical; max-inline-size: 60ch; color: oklch(90% 0.03 var(--h)); font-size: var(--text-sm); }
  .abas { display: flex; gap: var(--space-1); overflow-x: auto; border-block-end: var(--line); scrollbar-width: none; }
  .aba {
    position: relative; flex: none; display: grid; place-items: center; min-block-size: 2.9rem; padding: 0 var(--space-4);
    color: var(--color-text-muted); font-weight: 600; font-size: var(--text-sm); text-decoration: none;
  }
  .aba[aria-current="page"] { color: var(--color-text); }
  .aba { grid-auto-flow: column; gap: var(--space-2); }
  .aba-badge { display: inline-grid; place-items: center; min-inline-size: 1.05rem; block-size: 1.05rem; padding: 0 4px; border-radius: var(--radius-full); background: var(--color-accent); color: var(--color-on-accent); font: 600 0.6rem / 1 var(--font-mono); }
  .aba-chamada { margin-inline-start: auto; color: var(--color-accent-text); }
  .aba-chamada :deep(svg) { inline-size: 1rem; block-size: 1rem; }
  .ao-vivo--chamada { background: var(--color-surface); color: var(--color-text); border: 1px solid var(--color-accent); }
  .ao-vivo--chamada .ao-vivo-pulso { background: oklch(64% 0.2 25); }
  .ao-vivo--chamada .ao-vivo-cta { color: var(--color-accent-text); }
  .aba[aria-current="page"]::after { content: ""; position: absolute; inset: auto var(--space-2) -1px; block-size: 2px; background: var(--color-accent); }
  @media (hover: hover) { .aba:hover { color: var(--color-text); } }
  @media (width >= 48rem) { .banner-text { padding: var(--space-6) var(--space-8); } }
}
</style>
