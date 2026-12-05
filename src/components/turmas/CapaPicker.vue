<script setup lang="ts">
/** Escolha da capa: capa desenhada (sem foto) ou uma das fotos da galeria, sempre com o tratamento na cor da turma. */
import type { Turma } from '@/api/sala'
import TurmaCover from './TurmaCover.vue'
import { capas } from '@/data/capas'

defineProps<{ turma: Pick<Turma, 'id' | 'nome' | 'cor'> }>()
const model = defineModel<string>({ default: '' })
</script>

<template>
  <fieldset class="capas">
    <legend class="ui-label">Capa</legend>
    <label class="opcao">
      <input v-model="model" type="radio" name="capa" value="" class="visually-hidden" />
      <TurmaCover :turma="{ ...turma, capa: '' }" />
      <span class="nome small">Desenhada</span>
    </label>
    <label v-for="c in capas" :key="c.src" class="opcao">
      <input v-model="model" type="radio" name="capa" :value="c.src" class="visually-hidden" />
      <TurmaCover :turma="{ ...turma, capa: c.src }" />
      <span class="nome small">{{ c.nome }}</span>
    </label>
  </fieldset>
</template>

<style scoped>
@layer components {
  .capas { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); border: 0; padding: 0; margin: 0; }
  .capas legend { grid-column: 1 / -1; margin-block-end: var(--space-2); }
  .opcao { display: grid; gap: var(--space-1); cursor: pointer; }
  .opcao :deep(.cover) { border-radius: var(--radius-sm); outline: 2px solid transparent; outline-offset: 2px; transition: outline-color var(--dur-fast) var(--ease-ui); }
  .opcao:has(input:checked) :deep(.cover) { outline-color: var(--color-text); }
  .opcao:has(input:focus-visible) :deep(.cover) { outline-color: var(--color-focus); }
  .nome { color: var(--color-text-muted); }
  .opcao:has(input:checked) .nome { color: var(--color-text); font-weight: 600; }
  .small { font-size: var(--text-sm); }
}
</style>
