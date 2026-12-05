<script setup lang="ts">
/** Área de upload com arrastar e soltar + botão (o input real fica por baixo, acessível por teclado). */
import { ref, useId } from 'vue'
import AppIcon from './AppIcon.vue'
import { bytes } from '@/composables/format'

const props = withDefaults(defineProps<{ accept?: string; multiple?: boolean; maxBytes?: number; hint?: string }>(), { multiple: true, maxBytes: 25 * 1024 * 1024 })
const emit = defineEmits<{ files: [files: File[]]; rejected: [names: string[]] }>()
const over = ref(false)
const uid = useId()

function take(list: FileList | null | undefined) {
  if (!list?.length) return
  const all = [...list]
  const ok = all.filter((f) => f.size <= props.maxBytes)
  const bad = all.filter((f) => f.size > props.maxBytes).map((f) => f.name)
  if (ok.length) emit('files', props.multiple ? ok : ok.slice(0, 1))
  if (bad.length) emit('rejected', bad)
}
function onDrop(e: DragEvent) {
  over.value = false
  take(e.dataTransfer?.files)
}
function onInput(e: Event) {
  const input = e.target as HTMLInputElement
  take(input.files)
  input.value = ''
}
</script>

<template>
  <div class="drop" :data-over="over || undefined" @dragenter.prevent="over = true" @dragover.prevent="over = true" @dragleave.self="over = false" @drop.prevent="onDrop">
    <span class="mark" aria-hidden="true"><AppIcon name="upload" /></span>
    <p class="main"><strong>Arraste arquivos para cá</strong> ou <label :for="uid" class="pick">escolha no computador</label></p>
    <p class="hint">{{ hint ?? `Até ${bytes(maxBytes)} por arquivo` }}</p>
    <input :id="uid" class="visually-hidden" type="file" :accept="accept" :multiple="multiple" @change="onInput" />
  </div>
</template>

<style scoped>
@layer components {
  .drop {
    display: grid;
    justify-items: center;
    gap: var(--space-2);
    padding: var(--space-12) var(--space-6);
    border: 1.5px dashed var(--color-line);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    text-align: center;
    transition: border-color var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui), scale var(--dur-base) var(--ease-soft);
  }
  .drop[data-over] { border-color: var(--color-accent); background: color-mix(in oklch, var(--color-accent) 8%, var(--color-surface)); scale: 1.01; }
  .drop:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 3px; }
  .mark { display: grid; place-items: center; inline-size: 3rem; aspect-ratio: 1; margin-block-end: var(--space-2); border-radius: var(--radius-full); background: var(--color-surface-2); color: var(--color-accent-text); font-size: 1.25rem; }
  .drop[data-over] .mark { animation: bob 0.8s var(--ease-soft) infinite alternate; }
  @keyframes bob { to { translate: 0 -4px; } }
  .main { font-size: var(--text-sm); }
  .pick { color: var(--color-accent-text); font-weight: 600; text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
  .hint { color: var(--color-text-muted); font-size: var(--text-xs); }
}
</style>
