<script setup lang="ts">
/** Filtro em pílulas (categorias do blog e do portfólio). É um grupo de rádio acessível. */
import { useId } from 'vue'
defineProps<{ options: string[]; label: string }>()
const model = defineModel<string>({ required: true })
const name = useId()
</script>

<template>
  <fieldset class="chips">
    <legend class="visually-hidden">{{ label }}</legend>
    <label v-for="o in options" :key="o" class="chip" :data-active="model === o">
      <input v-model="model" class="visually-hidden" type="radio" :name="name" :value="o" />
      {{ o }}
    </label>
  </fieldset>
</template>

<style scoped>
@layer components {
  .chips { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-block-start: var(--space-8); padding: 0; border: 0; }
  .chip {
    display: inline-flex;
    align-items: center;
    min-block-size: 2.75rem;
    padding-inline: var(--space-6);
    border: var(--line);
    border-radius: var(--radius-full);
    font: 600 var(--text-sm) / 1 var(--font-text);
    cursor: pointer;
    transition: background-color var(--dur-base) var(--ease-soft), color var(--dur-base) var(--ease-soft), border-color var(--dur-base) var(--ease-soft);
  }
  .chip[data-active="true"] { background: var(--color-accent); border-color: var(--color-accent); color: var(--color-on-accent); }
  .chip:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 3px; }
  @media (hover: hover) { .chip:not([data-active="true"]):hover { border-color: var(--color-accent); } }
}
</style>
