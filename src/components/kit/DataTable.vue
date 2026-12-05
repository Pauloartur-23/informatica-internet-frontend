<script setup lang="ts" generic="T extends Record<string, any>">
/**
 * Tabela de dados: ordenação por coluna (aria-sort), seleção em lote, paginação, carregamento e vazio.
 * Células customizadas pelo slot #cell-<key>="{ row, value }". Ações em lote pelo slot #bulk="{ selected }".
 * Ordena e pagina no cliente; com API, passe os rows já da página e pageSize 0.
 */
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import UiPagination from './UiPagination.vue'
import SkeletonBlock from './SkeletonBlock.vue'

export interface Column<R> {
  key: string
  label: string
  sortable?: boolean
  align?: 'start' | 'end' | 'center'
  width?: string
  hideBelow?: 'md' | 'lg'
  value?: (row: R) => string | number
}
const props = withDefaults(defineProps<{
  columns: Column<T>[]; rows: T[]; caption: string; rowKey?: string; pageSize?: number; selectable?: boolean; loading?: boolean
  defaultSort?: { key: string; dir: 'asc' | 'desc' }
}>(), { rowKey: 'id', pageSize: 10 })
const selected = defineModel<string[]>('selected', { default: () => [] })

const sort = ref(props.defaultSort ?? null)
const page = ref(1)
const valueOf = (row: T, c: Column<T>) => (c.value ? c.value(row) : row[c.key])

const sorted = computed(() => {
  if (!sort.value) return props.rows
  const col = props.columns.find((c) => c.key === sort.value!.key)
  if (!col) return props.rows
  const dir = sort.value.dir === 'asc' ? 1 : -1
  return [...props.rows].sort((a, b) => {
    const va = valueOf(a, col)
    const vb = valueOf(b, col)
    return (typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'pt-BR')) * dir
  })
})
const visible = computed(() => (props.pageSize ? sorted.value.slice((page.value - 1) * props.pageSize, page.value * props.pageSize) : sorted.value))
watch(() => props.rows.length, () => (page.value = 1))

function toggleSort(key: string) {
  sort.value = sort.value?.key !== key ? { key, dir: 'asc' } : sort.value.dir === 'asc' ? { key, dir: 'desc' } : null
}
const ariaSort = (key: string) => (sort.value?.key === key ? (sort.value.dir === 'asc' ? 'ascending' : 'descending') : 'none')

const keyOf = (row: T) => String(row[props.rowKey])
const allOnPage = computed(() => visible.value.length > 0 && visible.value.every((r) => selected.value.includes(keyOf(r))))
const someOnPage = computed(() => !allOnPage.value && visible.value.some((r) => selected.value.includes(keyOf(r))))
function togglePage() {
  const ids = visible.value.map(keyOf)
  selected.value = allOnPage.value ? selected.value.filter((x) => !ids.includes(x)) : [...new Set([...selected.value, ...ids])]
}
function toggleRow(row: T) {
  const k = keyOf(row)
  selected.value = selected.value.includes(k) ? selected.value.filter((x) => x !== k) : [...selected.value, k]
}
</script>

<template>
  <div class="dt">
    <div v-if="selectable && selected.length" class="bulk" role="region" aria-label="Ações em lote">
      <span class="label">{{ selected.length }} {{ selected.length === 1 ? 'selecionado' : 'selecionados' }}</span>
      <slot name="bulk" :selected="selected" />
      <button type="button" class="clear" @click="selected = []">Limpar seleção</button>
    </div>
    <div class="scroll" data-lenis-prevent>
      <table>
        <caption class="visually-hidden">{{ caption }}</caption>
        <thead>
          <tr>
            <th v-if="selectable" class="check-col" scope="col">
              <input type="checkbox" :checked="allOnPage" :indeterminate="someOnPage" aria-label="Selecionar todos desta página" @change="togglePage" />
            </th>
            <th
              v-for="c in columns"
              :key="c.key"
              scope="col"
              :style="{ inlineSize: c.width }"
              :data-align="c.align"
              :data-hide="c.hideBelow"
              :aria-sort="c.sortable ? ariaSort(c.key) : undefined"
            >
              <button v-if="c.sortable" type="button" class="sort" @click="toggleSort(c.key)">
                {{ c.label }}
                <AppIcon :name="sort?.key === c.key ? (sort.dir === 'asc' ? 'arrowUp' : 'arrowDown') : 'sort'" class="sort-icon" />
              </button>
              <template v-else>{{ c.label }}</template>
            </th>
          </tr>
        </thead>
        <tbody v-if="loading">
          <tr v-for="i in Math.min(pageSize || 5, 6)" :key="i">
            <td v-if="selectable" />
            <td v-for="c in columns" :key="c.key" :data-hide="c.hideBelow"><SkeletonBlock height="0.9rem" :width="`${50 + ((i * 17) % 40)}%`" /></td>
          </tr>
        </tbody>
        <tbody v-else-if="visible.length">
          <tr v-for="row in visible" :key="keyOf(row)" :data-selected="selected.includes(keyOf(row)) || undefined">
            <td v-if="selectable" class="check-col">
              <input type="checkbox" :checked="selected.includes(keyOf(row))" :aria-label="`Selecionar linha ${keyOf(row)}`" @change="toggleRow(row)" />
            </td>
            <td v-for="c in columns" :key="c.key" :data-align="c.align" :data-hide="c.hideBelow">
              <slot :name="`cell-${c.key}`" :row="row" :value="valueOf(row, c)">{{ valueOf(row, c) }}</slot>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="!loading && !visible.length" class="empty"><slot name="empty"><p class="muted">Nada por aqui.</p></slot></div>
    </div>
    <UiPagination v-if="pageSize && rows.length > pageSize" v-model="page" :total="rows.length" :page-size="pageSize" />
  </div>
</template>

<style scoped>
@layer components {
  .dt { display: grid; gap: var(--space-4); min-inline-size: 0; }
  .scroll { overflow-x: auto; border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); }
  table { inline-size: 100%; border-collapse: collapse; font-size: var(--text-sm); }
  th {
    padding: var(--space-3) var(--space-4);
    border-block-end: var(--line);
    color: var(--color-text-muted);
    font: 500 var(--text-xs) / 1.2 var(--font-mono);
    letter-spacing: 0.06em;
    text-align: start;
    text-transform: uppercase;
    white-space: nowrap;
  }
  td { padding: var(--row-pad) var(--space-4); border-block-end: var(--line); vertical-align: middle; }
  tbody tr:last-child td { border-block-end: 0; }
  tbody tr { transition: background-color var(--dur-fast) var(--ease-ui); }
  tbody tr[data-selected] { background: color-mix(in oklch, var(--color-accent) 8%, transparent); }
  @media (hover: hover) { tbody tr:hover { background: color-mix(in oklch, var(--color-text) 3%, transparent); } }
  [data-align="end"] { text-align: end; }
  [data-align="center"] { text-align: center; }
  .check-col { inline-size: 2.75rem; padding-inline-end: 0; }
  .check-col input { inline-size: 1rem; block-size: 1rem; accent-color: var(--color-accent); }
  .sort { display: inline-flex; align-items: center; gap: var(--space-1); font: inherit; letter-spacing: inherit; text-transform: inherit; color: inherit; }
  th[aria-sort="ascending"] .sort, th[aria-sort="descending"] .sort { color: var(--color-text); }
  .sort-icon { inline-size: 0.95em; opacity: 0.6; }
  @media (hover: hover) { .sort:hover { color: var(--color-text); } }
  .empty { display: grid; place-items: center; padding: var(--space-12) var(--space-4); }
  .bulk {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-wrap: wrap;
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    border: 1px solid color-mix(in oklch, var(--color-accent) 40%, transparent);
    border-radius: var(--radius-md);
    background: color-mix(in oklch, var(--color-accent) 10%, var(--color-surface));
  }
  .clear { margin-inline-start: auto; color: var(--color-text-muted); font-size: var(--text-sm); text-decoration: underline; text-underline-offset: 0.2em; }
  @media (width < 48rem) { [data-hide="md"], [data-hide="lg"] { display: none; } }
  @media (width < 64rem) { [data-hide="lg"] { display: none; } }
}
</style>
