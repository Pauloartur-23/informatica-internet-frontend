<script setup lang="ts">
/** Atividades da turma, agrupadas por tópico, com filtro por tipo. Professor vê rascunhos e cria novas. */
import { computed, inject, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import UiButton from '@/components/kit/UiButton.vue'
import UiBadge from '@/components/kit/UiBadge.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import { atividadesApi, type Atividade, type TipoAtividade } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { TURMA_KEY, statusLabel, tipoLabel, nomeAtividade } from '@/composables/turma'
import { dateAndTime } from '@/composables/format'

const { turma, souProfessor } = inject(TURMA_KEY)!
const lista = ref<Atividade[]>([])
const carregando = ref(true)
const erro = ref('')
const filtro = ref<'todas' | TipoAtividade>('todas')

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    lista.value = await atividadesApi.listar({ turma: turma.value.id })
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(() => { carregar(); if (!souProfessor.value) sincronizarLeituras(turma.value.id) })

const filtros = computed(() => [
  { id: 'todas' as const, label: 'Todas', n: lista.value.length },
  ...(['material', 'tarefa', 'prova'] as TipoAtividade[]).map((t) => ({ id: t, label: { material: 'Materiais', tarefa: 'Tarefas', prova: 'Provas' }[t], n: lista.value.filter((a) => a.tipo === t).length })),
])
const grupos = computed(() => {
  const visiveis = lista.value.filter((a) => filtro.value === 'todas' || a.tipo === filtro.value)
  const mapa = new Map<string, Atividade[]>()
  for (const a of visiveis) {
    const chave = a.topico || ''
    mapa.set(chave, [...(mapa.get(chave) ?? []), a])
  }
  return [...mapa.entries()].sort(([a], [b]) => (a ? (b ? a.localeCompare(b) : 1) : -1)).map(([topico, itens]) => ({ topico, itens }))
})
const icone = (t: TipoAtividade) => (t === 'prova' ? 'checkSquare' : t === 'tarefa' ? 'edit' : 'book')
import { foiLido, sincronizarLeituras } from '@/composables/leitura'
</script>

<template>
  <div class="atividades">
    <div class="barra">
      <div class="chips" role="group" aria-label="Filtrar por tipo">
        <button v-for="f in filtros" :key="f.id" type="button" class="chip" :aria-pressed="filtro === f.id" @click="filtro = f.id">
          {{ f.label }} <span class="num muted">{{ f.n }}</span>
        </button>
      </div>
      <UiButton v-if="souProfessor" label="Nova atividade" icon="plus" variant="primary" :to="`/turmas/${turma.id}/atividades/nova`" />
    </div>

    <ApiStatus :error="erro" @retry="carregar" />

    <div v-if="carregando" class="lista"><SkeletonBlock v-for="i in 3" :key="i" height="4.5rem" /></div>

    <EmptyState
      v-else-if="!grupos.length"
      icon="layers"
      :title="filtro === 'todas' ? 'Nenhuma atividade ainda' : `Nenhuma ${tipoLabel[filtro].toLowerCase()} por aqui`"
      :text="souProfessor ? 'Lance um material, uma tarefa ou uma prova.' : 'Quando o professor publicar, aparece aqui.'"
    >
      <UiButton v-if="souProfessor" label="Nova atividade" icon="plus" variant="primary" :to="`/turmas/${turma.id}/atividades/nova`" />
    </EmptyState>

    <section v-for="g in grupos" v-else :key="g.topico" class="grupo">
      <h2 v-if="g.topico || grupos.length > 1" class="grupo-titulo">{{ g.topico || 'Sem tópico' }}</h2>
      <ul role="list" class="lista">
        <li v-for="a in g.itens" :key="a.id">
          <RouterLink :to="`/turmas/${turma.id}/atividades/${a.id}`" class="linha" :data-tipo="a.tipo">
            <span class="icone" aria-hidden="true"><AppIcon :name="icone(a.tipo)" /></span>
            <span class="texto">
              <strong class="titulo">{{ a.titulo }}</strong>
              <span class="meta muted">
                <span>{{ nomeAtividade(a) }}</span>
                <span v-if="a.total_questoes">{{ a.total_questoes }} {{ a.total_questoes === 1 ? 'questão' : 'questões' }}</span>
                <span v-if="a.tempo_limite">{{ a.tempo_limite }} min</span>
                <span v-if="a.prazo">Prazo {{ dateAndTime(a.prazo) }}</span>
              </span>
            </span>
            <UiBadge v-if="souProfessor && a.status !== 'publicada'" :label="statusLabel[a.status]" tone="warning" />
            <UiBadge v-else-if="!souProfessor && a.tipo === 'material'" :label="foiLido(a.id) ? 'Lido' : 'Não lido'" :tone="foiLido(a.id) ? 'neutral' : 'accent'" :dot="!foiLido(a.id)" />
            <AppIcon v-if="a.fixada" name="pin" class="fix" />
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
@layer components {
  .atividades { display: grid; gap: var(--space-6); }
  .barra { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); }
  .chips { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .chip { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.5rem; padding: 0 var(--space-4); border: var(--line); border-radius: var(--radius-full); font-size: var(--text-sm); font-weight: 600; }
  .chip[aria-pressed="true"] { border-color: var(--color-text); background: var(--color-text); color: var(--color-bg); }
  .chip[aria-pressed="true"] .muted { color: inherit; opacity: 0.7; }
  .grupo { display: grid; gap: var(--space-3); }
  .grupo-titulo { padding-block-end: var(--space-2); border-block-end: var(--line); font-size: var(--text-lg); letter-spacing: -0.03em; }
  .lista { display: grid; gap: var(--space-2); }
  .linha {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: center; gap: var(--space-4);
    padding: var(--space-3) var(--space-4); border: var(--line); border-radius: var(--radius-md); color: inherit; text-decoration: none;
    transition: border-color var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui);
  }
  @media (hover: hover) { .linha:hover { border-color: color-mix(in oklch, var(--color-accent) 55%, transparent); background: var(--color-surface); } }
  .icone { display: grid; place-items: center; inline-size: 2.6rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-text-muted); }
  .linha[data-tipo="prova"] .icone { background: color-mix(in oklch, var(--color-accent) 20%, transparent); color: var(--color-accent-text); }
  .texto { display: grid; gap: 2px; min-inline-size: 0; }
  .titulo { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); font-size: var(--text-sm); }
  .meta span + span::before { content: "·"; margin-inline-end: var(--space-3); }
  .fix { color: var(--color-accent-text); }
}
</style>
