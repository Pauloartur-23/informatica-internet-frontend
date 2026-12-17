<script setup lang="ts">
/** Player de áudio da conversa: botão de tocar, barrinhas que vão se pintando e a duração. */
import { computed, onBeforeUnmount, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'

const props = defineProps<{ src: string; duracao?: number | null; semente?: number }>()
const audio = ref<HTMLAudioElement | null>(null)
const tocando = ref(false)
const atual = ref(0)
const total = ref(props.duracao || 0)

// Barras fixas, geradas a partir do id (sempre o mesmo desenho para o mesmo áudio)
const barras = computed(() => {
  let x = (props.semente ?? 7) * 9301 + 49297
  return Array.from({ length: 32 }, () => {
    x = (x * 9301 + 49297) % 233280
    return 0.25 + (x / 233280) * 0.75
  })
})
const progresso = computed(() => (total.value ? Math.min(1, atual.value / total.value) : 0))
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

function alternar() {
  const a = audio.value
  if (!a) return
  if (a.paused) void a.play()
  else a.pause()
}
function pular(e: MouseEvent) {
  const a = audio.value
  if (!a || !total.value) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  a.currentTime = ((e.clientX - r.left) / r.width) * total.value
}
function aoCarregar() {
  const d = audio.value?.duration
  if (d && Number.isFinite(d)) total.value = d
}
onBeforeUnmount(() => audio.value?.pause())
</script>

<template>
  <div class="audio" :data-tocando="tocando || undefined">
    <button type="button" class="tocar" :aria-label="tocando ? 'Pausar áudio' : 'Tocar áudio'" @click="alternar">
      <AppIcon :name="tocando ? 'pause' : 'play'" />
    </button>
    <div class="onda" role="slider" aria-label="Posição do áudio" :aria-valuenow="Math.round(atual)" aria-valuemin="0" :aria-valuemax="Math.round(total)" tabindex="-1" @click="pular">
      <span v-for="(h, i) in barras" :key="i" :style="{ blockSize: `${h * 100}%` }" :data-ouvida="i / barras.length < progresso || undefined" />
    </div>
    <span class="tempo num">{{ fmt(tocando || atual ? atual : total) }}</span>
    <audio
      ref="audio" :src="src" preload="metadata"
      @play="tocando = true" @pause="tocando = false" @ended="tocando = false; atual = 0"
      @timeupdate="atual = audio?.currentTime || 0" @loadedmetadata="aoCarregar"
    />
  </div>
</template>

<style scoped>
@layer components {
  .audio { display: flex; align-items: center; gap: var(--space-3); inline-size: min(17rem, 62vw); padding-block: 2px; }
  .tocar {
    display: grid; place-items: center; flex: none; inline-size: 2.4rem; aspect-ratio: 1; border-radius: 50%;
    background: color-mix(in oklch, currentColor 16%, transparent); color: inherit; transition: scale var(--dur-fast) var(--ease-ui);
  }
  .tocar :deep(svg) { inline-size: 1rem; }
  .tocar:active { scale: 0.92; }
  .onda { flex: 1; display: flex; align-items: center; gap: 2px; block-size: 1.8rem; cursor: pointer; }
  .onda span { flex: 1; min-block-size: 3px; border-radius: 2px; background: currentColor; opacity: 0.35; transition: opacity var(--dur-fast) var(--ease-ui); }
  .onda span[data-ouvida] { opacity: 1; }
  .tempo { flex: none; min-inline-size: 2.4rem; font: 500 var(--text-xs) / 1 var(--font-mono); opacity: 0.8; }
}
</style>
