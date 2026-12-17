<script setup lang="ts">
/**
 * A fazer: tarefas e provas das turmas em que você estuda, separadas em pendentes, atrasadas e concluídas.
 * Quem dá aula ganha uma aba com os prazos das próprias turmas.
 */
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import UiButton from '@/components/kit/UiButton.vue'
import { atividadesApi, type Atividade, type Entrega } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useTurmasStore } from '@/stores/turmas'
import { tipoLabel, turmaHue, nomeAtividade } from '@/composables/turma'
import { dateAndTime, relative } from '@/composables/format'
import './painel.css'

type Aba = 'pendentes' | 'atrasadas' | 'concluidas' | 'ensino'
interface Item { a: Atividade; entrega: Entrega | null }

const turmas = useTurmasStore()
const itens = ref<Item[]>([])
const ensino = ref<Atividade[]>([])
const carregando = ref(true)
const erro = ref('')
const aba = ref<Aba>('pendentes')

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    await turmas.carregar()
    const papel = new Map(turmas.lista.map((t) => [t.id, t.papel]))
    const todas = (await atividadesApi.listar({ status: 'publicada' })).filter((a) => a.tipo !== 'material')
    const minhas = todas.filter((a) => papel.get(a.turma) === 'aluno').slice(0, 60)
    ensino.value = todas.filter((a) => papel.get(a.turma) === 'professor' && a.prazo && new Date(a.prazo) > new Date())
      .sort((x, y) => x.prazo!.localeCompare(y.prazo!))
    itens.value = await Promise.all(minhas.map(async (a) => {
      try {
        const es = await atividadesApi.minhasEntregas(a.id)
        return { a, entrega: es.find((e) => e.status !== 'em_andamento') ?? null }
      } catch {
        return { a, entrega: null }
      }
    }))
    if (!minhas.length && ensino.value.length) aba.value = 'ensino'
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const agora = Date.now()
const porPrazo = (x: Item, y: Item) => (x.a.prazo ?? '9999').localeCompare(y.a.prazo ?? '9999')
const pendentes = computed(() => itens.value.filter((i) => !i.entrega && (!i.a.prazo || +new Date(i.a.prazo) >= agora)).sort(porPrazo))
const atrasadas = computed(() => itens.value.filter((i) => !i.entrega && i.a.prazo && +new Date(i.a.prazo) < agora).sort(porPrazo))
const concluidas = computed(() => itens.value.filter((i) => i.entrega).sort((x, y) => (y.entrega!.enviada_em ?? '').localeCompare(x.entrega!.enviada_em ?? '')))
const abas = computed(() => [
  { id: 'pendentes' as const, label: 'Pendentes', n: pendentes.value.length },
  { id: 'atrasadas' as const, label: 'Atrasadas', n: atrasadas.value.length },
  { id: 'concluidas' as const, label: 'Concluídas', n: concluidas.value.length },
  ...(turmas.ensino.length ? [{ id: 'ensino' as const, label: 'Das minhas turmas', n: ensino.value.length }] : []),
])
const lista = computed<Item[]>(() =>
  aba.value === 'pendentes' ? pendentes.value : aba.value === 'atrasadas' ? atrasadas.value : aba.value === 'concluidas' ? concluidas.value : ensino.value.map((a) => ({ a, entrega: null })),
)
const cor = (id: number) => { const t = turmas.lista.find((x) => x.id === id); return t ? turmaHue(t) : 255 }
const vazio: Record<Aba, string> = {
  pendentes: 'Nada pendente. Quando o professor publicar uma tarefa ou prova, ela aparece aqui.',
  atrasadas: 'Nenhuma atividade atrasada. Continue assim!',
  concluidas: 'Você ainda não entregou nenhuma atividade.',
  ensino: 'Nenhum prazo aberto nas turmas em que você dá aula.',
}
function detalhe(i: Item) {
  if (i.entrega) return i.entrega.nota != null ? `Nota ${i.entrega.nota}` : i.entrega.status === 'devolvida' ? 'Devolvida' : 'Entregue'
  if (!i.a.prazo) return 'Sem prazo'
  return `Vence ${relative(i.a.prazo)}`
}
</script>

<template>
  <div class="painel">
    <PaginaTopo title="A fazer" text="Tudo o que você precisa entregar, de todas as turmas, num só lugar." />

    <div class="painel-filtros" role="group" aria-label="Filtrar atividades">
      <button v-for="f in abas" :key="f.id" type="button" class="painel-filtro" :aria-pressed="aba === f.id" @click="aba = f.id">
        {{ f.label }} <span class="n">{{ f.n }}</span>
      </button>
    </div>

    <ApiStatus :error="erro" @retry="carregar" />
    <div v-if="carregando" class="lista" aria-busy="true"><SkeletonBlock v-for="i in 4" :key="i" height="4.5rem" /></div>
    <ul v-else-if="lista.length" role="list" class="lista">
      <li v-for="i in lista" :key="i.a.id">
        <RouterLink :to="`/turmas/${i.a.turma}/atividades/${i.a.id}`" class="item painel-caixa" :style="{ '--h': cor(i.a.turma) }" :data-aba="aba">
          <span class="item-ico" aria-hidden="true"><AppIcon :name="i.a.tipo === 'prova' ? 'checkSquare' : 'fileText'" /></span>
          <span class="item-texto">
            <strong>{{ i.a.titulo }}</strong>
            <span>{{ nomeAtividade(i.a) }} · {{ i.a.turma_nome }}<template v-if="i.a.prazo"> · {{ dateAndTime(i.a.prazo) }}</template></span>
          </span>
          <span class="item-estado">{{ detalhe(i) }}</span>
        </RouterLink>
      </li>
    </ul>
    <EmptyState v-else-if="!erro" icon="checkSquare" :title="aba === 'concluidas' ? 'Nada entregue ainda' : 'Tudo em dia'" :text="vazio[aba]">
      <UiButton v-if="!turmas.lista.length" label="Ver turmas" icon="users" to="/turmas/todas" />
    </EmptyState>
  </div>
</template>

<style scoped>
@layer components {
  .lista { display: grid; gap: var(--space-2); }
  .item {
    display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-4); color: inherit; text-decoration: none;
    transition: border-color var(--dur-fast) var(--ease-ui), translate var(--dur-base) var(--ease-soft);
  }
  @media (hover: hover) { .item:hover { border-color: var(--color-accent); translate: 2px 0; } }
  .item-ico { display: grid; place-items: center; flex: none; inline-size: 2.5rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: oklch(55% 0.14 var(--h)); color: oklch(98% 0.01 var(--h)); }
  .item-texto { display: grid; flex: 1; min-inline-size: 0; }
  .item-texto strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .item-texto span { color: var(--color-text-muted); font-size: var(--text-sm); }
  .item-estado { flex: none; color: var(--color-accent-text); font: 600 var(--text-xs) / 1.3 var(--font-mono); letter-spacing: 0.04em; text-transform: uppercase; }
  .item[data-aba="atrasadas"] .item-estado { color: var(--color-danger); }
  @media (width < 40rem) { .item { flex-wrap: wrap; } .item-estado { inline-size: 100%; padding-inline-start: calc(2.5rem + var(--space-4)); } }
}
</style>
