<script setup lang="ts">
/** Escolher a capa (banner) de uma atividade: uma das fotos da galeria ou uma imagem enviada. */
import { ref } from 'vue'
import UiModal from '@/components/kit/UiModal.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { arquivosApi } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { capas } from '@/data/capas'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ atividadeId?: number; titulo?: string }>()
const aberto = defineModel<boolean>({ default: false })
const capa = defineModel<string>('capa', { default: '' })
const toast = useToast()
const enviando = ref(false)

function escolher(src: string) {
  capa.value = src
  aberto.value = false
}
async function enviar(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  enviando.value = true
  try {
    const a = await arquivosApi.enviar(f, props.atividadeId ? { atividade: props.atividadeId } : {})
    if (a.url) escolher(a.url)
  } catch (err) {
    toast.show(errorMessage(err), 'error')
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <UiModal v-model="aberto" :title="titulo ?? 'Capa da atividade'" size="lg">
    <div class="capas">
      <label class="enviar" :aria-busy="enviando">
        <input type="file" accept="image/*" class="visually-hidden" @change="enviar" />
        <AppIcon name="upload" />
        <strong>{{ enviando ? 'Enviando…' : 'Enviar imagem' }}</strong>
        <span class="muted">JPG, PNG ou WebP, de preferência larga.</span>
      </label>
      <button v-for="c in capas" :key="c.src" type="button" class="opcao" :aria-pressed="capa === c.src" @click="escolher(c.src)">
        <img :src="c.src" alt="" loading="lazy" />
        <span>{{ c.nome }}</span>
      </button>
    </div>
  </UiModal>
</template>

<style scoped>
@layer components {
  .capas { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 12rem), 1fr)); }
  .enviar, .opcao { display: grid; gap: var(--space-2); padding: var(--space-2); border: var(--line); border-radius: var(--radius-sm); text-align: start; cursor: pointer; }
  .enviar { place-content: center; justify-items: center; text-align: center; min-block-size: 8rem; border-style: dashed; color: var(--color-accent-text); }
  .enviar .muted { font-size: var(--text-xs); }
  .enviar:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .opcao img { inline-size: 100%; aspect-ratio: 16 / 7; object-fit: cover; border-radius: 3px; }
  .opcao span { font-size: var(--text-sm); font-weight: 600; }
  .opcao[aria-pressed="true"] { border-color: var(--color-accent); box-shadow: 0 0 0 1px var(--color-accent); }
  @media (hover: hover) { .enviar:hover, .opcao:hover { border-color: var(--color-accent); } }
}
</style>
