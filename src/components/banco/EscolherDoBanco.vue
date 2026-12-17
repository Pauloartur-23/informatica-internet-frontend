<script setup lang="ts">
/** Escolher questões de um banco para colocar na atividade (todas de uma vez ou só algumas). */
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/kit/UiModal.vue'
import UiButton from '@/components/kit/UiButton.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import QuestaoResumo from './QuestaoResumo.vue'
import { bancosApi, type Banco, type QuestaoBanco } from '@/api/sala'
import { errorMessage } from '@/api/errors'

const aberto = defineModel<boolean>({ default: false })
const emit = defineEmits<{ questoes: [lista: Record<string, unknown>[]] }>()

const bancos = ref<Banco[] | null>(null)
const banco = ref<number | null>(null)
const questoes = ref<QuestaoBanco[] | null>(null)
const marcadas = ref<Set<number>>(new Set())
const erro = ref('')

watch(aberto, async (v) => {
  if (!v || bancos.value) return
  try {
    bancos.value = await bancosApi.listar()
    if (bancos.value.length) banco.value = bancos.value[0]!.id
  } catch (e) {
    erro.value = errorMessage(e)
  }
})
watch(banco, async (id) => {
  questoes.value = null
  if (!id) return
  try {
    questoes.value = await bancosApi.questoes(id)
    marcadas.value = new Set(questoes.value.map((q) => q.id))
  } catch (e) {
    erro.value = errorMessage(e)
  }
})
const todas = computed(() => !!questoes.value?.length && marcadas.value.size === questoes.value.length)
function alternarTodas() {
  marcadas.value = todas.value ? new Set() : new Set(questoes.value?.map((q) => q.id))
}
function alternar(id: number) {
  const s = new Set(marcadas.value)
  if (s.has(id)) s.delete(id)
  else s.add(id)
  marcadas.value = s
}
function confirmar() {
  emit('questoes', (questoes.value ?? []).filter((q) => marcadas.value.has(q.id)).map((q) => structuredClone(q.dados)))
  aberto.value = false
}
</script>

<template>
  <UiModal v-model="aberto" title="Adicionar do banco de questões" description="Junte várias questões e use “Sortear por aluno” para cada um receber uma prova diferente." size="lg">
    <p v-if="erro" class="eb-erro" role="alert">{{ erro }}</p>
    <SkeletonBlock v-else-if="!bancos" height="12rem" />
    <EmptyState v-else-if="!bancos.length" compact icon="database" title="Nenhum banco ainda" text="Crie um banco e importe suas questões de um PDF, Markdown, CSV ou texto.">
      <UiButton label="Abrir banco de questões" to="/banco" variant="primary" icon="arrowRight" />
    </EmptyState>
    <div v-else class="eb">
      <div class="eb-topo">
        <label class="ui-field eb-banco">
          <span class="ui-label">Banco</span>
          <select v-model="banco" class="ui-select">
            <option v-for="b in bancos" :key="b.id" :value="b.id">{{ b.nome }} ({{ b.total }})</option>
          </select>
        </label>
        <button v-if="questoes?.length" type="button" class="eb-todas" @click="alternarTodas">{{ todas ? 'Desmarcar todas' : 'Marcar todas' }}</button>
      </div>
      <SkeletonBlock v-if="!questoes" height="10rem" />
      <p v-else-if="!questoes.length" class="eb-vazio">Esse banco está vazio.</p>
      <ul v-else class="eb-lista">
        <li v-for="(q, i) in questoes" :key="q.id" class="eb-item" :data-off="!marcadas.has(q.id) || undefined">
          <input :id="`eb-${q.id}`" type="checkbox" class="ui-check" :checked="marcadas.has(q.id)" @change="alternar(q.id)" />
          <label :for="`eb-${q.id}`" class="eb-q"><QuestaoResumo :dados="q.dados" :numero="i + 1" /></label>
        </li>
      </ul>
    </div>
    <template #footer>
      <UiButton label="Cancelar" variant="ghost" @click="aberto = false" />
      <UiButton :label="`Adicionar ${marcadas.size}`" variant="primary" icon="plus" :disabled="!marcadas.size || !questoes" @click="confirmar" />
    </template>
  </UiModal>
</template>

<style scoped>
@layer components {
  .eb { display: grid; gap: var(--space-4); }
  .eb-topo { display: flex; align-items: end; gap: var(--space-3); flex-wrap: wrap; }
  .eb-banco { flex: 1 1 16rem; }
  .eb-todas { min-block-size: var(--control-h, 2.5rem); padding: 0 var(--space-3); border: var(--line); border-radius: var(--radius-sm); background: transparent; color: var(--color-text); font-weight: 600; font-size: var(--text-sm); }
  .eb-lista { display: grid; gap: var(--space-2); list-style: none; padding: 0; max-block-size: 52vh; overflow: auto; }
  .eb-item { display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); align-items: start; padding: var(--space-3) var(--space-4); background: var(--color-surface); border-radius: var(--radius-sm); }
  .eb-item[data-off] { opacity: 0.5; }
  .eb-q { cursor: pointer; min-inline-size: 0; }
  .eb-vazio { color: var(--color-text-muted); }
  .eb-erro { color: var(--color-danger); }
}
</style>
