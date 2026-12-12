<script setup lang="ts">
/** Arquivos: tudo o que foi anexado nas atividades e entregas das suas turmas. */
import { computed, onMounted, ref } from 'vue'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import type { IconName } from '@/components/kit/icons'
import { arquivosApi, type Arquivo } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { bytes, dateShort } from '@/composables/format'
import './painel.css'

const arquivos = ref<Arquivo[]>([])
const carregando = ref(true)
const erro = ref('')
const busca = ref('')
type Filtro = 'todos' | 'atividades' | 'entregas'
const filtro = ref<Filtro>('todos')

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    arquivos.value = (await arquivosApi.listar({})).sort((a, b) => b.criado_em.localeCompare(a.criado_em))
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const filtros = computed(() => [
  { id: 'todos' as const, label: 'Todos', n: arquivos.value.length },
  { id: 'atividades' as const, label: 'Das atividades', n: arquivos.value.filter((a) => a.atividade).length },
  { id: 'entregas' as const, label: 'Das entregas', n: arquivos.value.filter((a) => a.entrega).length },
])
const visiveis = computed(() => {
  const q = busca.value.trim().toLowerCase()
  return arquivos.value
    .filter((a) => filtro.value === 'todos' || (filtro.value === 'atividades' ? a.atividade : a.entrega))
    .filter((a) => !q || a.nome.toLowerCase().includes(q))
})
function icone(a: Arquivo): IconName {
  const t = a.tipo_arquivo || ''
  if (t.startsWith('image/')) return 'image'
  if (t.startsWith('video/')) return 'video'
  if (t.includes('pdf') || t.startsWith('text/')) return 'fileText'
  return 'file'
}
</script>

<template>
  <div class="painel">
    <PaginaTopo title="Arquivos" text="Materiais e entregas anexados nas suas turmas." />

    <div class="barra">
      <div class="painel-filtros" role="group" aria-label="Filtrar arquivos">
        <button v-for="f in filtros" :key="f.id" type="button" class="painel-filtro" :aria-pressed="filtro === f.id" @click="filtro = f.id">
          {{ f.label }} <span class="n">{{ f.n }}</span>
        </button>
      </div>
      <label class="busca">
        <AppIcon name="search" />
        <span class="visually-hidden">Buscar arquivo</span>
        <input v-model="busca" type="search" placeholder="Buscar pelo nome" />
      </label>
    </div>

    <ApiStatus :error="erro" @retry="carregar" />
    <div v-if="carregando" class="lista" aria-busy="true"><SkeletonBlock v-for="i in 4" :key="i" height="4rem" /></div>
    <ul v-else-if="visiveis.length" role="list" class="lista painel-caixa">
      <li v-for="a in visiveis" :key="a.id" class="arq">
        <span class="arq-ico" aria-hidden="true"><AppIcon :name="icone(a)" /></span>
        <span class="arq-texto">
          <strong>{{ a.nome }}</strong>
          <span>{{ a.entrega ? 'Entrega' : 'Atividade' }} · {{ bytes(a.tamanho) }} · {{ dateShort(a.criado_em) }}</span>
        </span>
        <a v-if="a.url" :href="a.url" class="arq-baixar" target="_blank" rel="noopener" :aria-label="`Abrir ${a.nome}`" title="Abrir"><AppIcon name="download" /></a>
      </li>
    </ul>
    <EmptyState v-else-if="!erro" icon="folder" :title="busca ? 'Nenhum arquivo com esse nome' : 'Nenhum arquivo ainda'" text="Os arquivos anexados em atividades e entregas aparecem aqui." />
  </div>
</template>

<style scoped>
@layer components {
  .barra { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; margin-block-end: calc(var(--space-4) * -1); }
  .busca { display: flex; align-items: center; gap: var(--space-2); min-inline-size: min(100%, 18rem); padding: 0 var(--space-3); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); color: var(--color-text-muted); }
  .busca:focus-within { border-color: var(--color-accent); }
  .busca input { flex: 1; min-block-size: 2.4rem; border: 0; background: transparent; color: var(--color-text); font: inherit; outline: none; }
  .lista { display: grid; gap: var(--space-2); }
  .lista.painel-caixa { gap: 0; }
  .arq { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-4); }
  .arq + .arq { border-block-start: var(--line); }
  .arq-ico { display: grid; place-items: center; flex: none; inline-size: 2.5rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-accent) 16%, transparent); color: var(--color-accent-text); }
  .arq-texto { display: grid; flex: 1; min-inline-size: 0; }
  .arq-texto strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .arq-texto span { color: var(--color-text-muted); font-size: var(--text-sm); }
  .arq-baixar { display: grid; place-items: center; inline-size: 2.5rem; aspect-ratio: 1; border: var(--line); border-radius: var(--radius-sm); color: var(--color-text-muted); }
  @media (hover: hover) { .arq-baixar:hover { border-color: var(--color-accent); color: var(--color-accent-text); } }
}
</style>
