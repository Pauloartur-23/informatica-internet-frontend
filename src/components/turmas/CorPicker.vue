<script setup lang="ts">
/** Escolha da cor da turma entre os matizes permitidos (sem verde). */
import { MATIZES } from '@/composables/turma'

const model = defineModel<string>({ default: '' })
const nomes: Record<number, string> = { 255: 'Azul', 285: 'Violeta', 320: 'Magenta', 350: 'Rosa', 20: 'Vermelho', 45: 'Laranja', 70: 'Âmbar', 230: 'Azul-petróleo' }
</script>

<template>
  <fieldset class="cores">
    <legend class="ui-label">Cor da turma</legend>
    <label v-for="h in MATIZES" :key="h" class="cor" :style="{ '--h': h }">
      <input v-model="model" type="radio" name="cor" :value="String(h)" class="visually-hidden" />
      <span class="dot" aria-hidden="true" />
      <span class="visually-hidden">{{ nomes[h] }}</span>
    </label>
  </fieldset>
</template>

<style scoped>
@layer components {
  .cores { display: flex; flex-wrap: wrap; gap: var(--space-2); border: 0; padding: 0; margin: 0; }
  .cores legend { margin-block-end: var(--space-2); }
  .cor { display: grid; place-items: center; inline-size: 2.75rem; aspect-ratio: 1; border-radius: 50%; cursor: pointer; }
  .dot { inline-size: 1.75rem; aspect-ratio: 1; border-radius: 50%; background: linear-gradient(160deg, oklch(55% 0.14 var(--h)), oklch(30% 0.08 var(--h))); box-shadow: 0 0 0 2px transparent; transition: box-shadow var(--dur-fast) var(--ease-ui); }
  .cor:has(input:checked) .dot { box-shadow: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-text); }
  .cor:has(input:focus-visible) .dot { box-shadow: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-focus); }
}
</style>
