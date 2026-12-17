<script setup lang="ts">
/** Convite com QR Code: o professor projeta na sala e os alunos entram apontando a câmera. */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import QRCode from 'qrcode'
import UiModal from '@/components/kit/UiModal.vue'
import UiButton from '@/components/kit/UiButton.vue'
import { linkConvite } from '@/composables/turma'

const props = defineProps<{ codigo: string; nome?: string }>()
const aberto = defineModel<boolean>({ default: false })
const svg = ref('')
const projetando = ref(false)
const caixa = ref<HTMLElement | null>(null)

watch([aberto, () => props.codigo], async ([v]) => {
  if (!v) return
  svg.value = await QRCode.toString(linkConvite(props.codigo), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b0d12', light: '#ffffff' } })
}, { immediate: true })

async function projetar() {
  projetando.value = true
  try { await caixa.value?.requestFullscreen?.() } catch { /* navegador sem tela cheia */ }
}
function sairProjecao() {
  projetando.value = false
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}
const aoSairTelaCheia = () => { if (!document.fullscreenElement) projetando.value = false }
onMounted(() => document.addEventListener('fullscreenchange', aoSairTelaCheia))
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', aoSairTelaCheia))
</script>

<template>
  <UiModal v-model="aberto" title="Convidar com QR Code" description="Aponte a câmera do celular para entrar na turma." size="md">
    <div ref="caixa" class="cq" :data-projetando="projetando || undefined">
      <p v-if="projetando && nome" class="cq-nome">{{ nome }}</p>
      <div class="cq-qr" role="img" :aria-label="`QR Code do convite para a turma, código ${codigo}`" v-html="svg" />
      <div class="cq-texto">
        <p class="label muted">Ou digite o código</p>
        <p class="cq-codigo" translate="no">{{ codigo }}</p>
        <p class="cq-link muted">{{ linkConvite(codigo) }}</p>
      </div>
      <UiButton v-if="projetando" label="Sair da tela cheia" icon="x" class="cq-sair" @click="sairProjecao" />
    </div>
    <template #footer>
      <UiButton label="Fechar" variant="ghost" @click="aberto = false" />
      <UiButton label="Projetar na sala" icon="maximize" variant="primary" @click="projetar" />
    </template>
  </UiModal>
</template>

<style scoped>
@layer components {
  .cq { display: grid; justify-items: center; gap: var(--space-4); text-align: center; }
  .cq-qr { inline-size: min(100%, 15rem); padding: var(--space-3); border-radius: var(--radius-sm); background: #fff; }
  .cq-qr :deep(svg) { display: block; inline-size: 100%; block-size: auto; }
  .cq-texto { display: grid; gap: var(--space-1); }
  .cq-codigo { font: 700 clamp(1.8rem, 1.4rem + 1.6vw, 2.6rem) / 1 var(--font-mono); letter-spacing: 0.1em; color: var(--color-accent-text); }
  .cq-link { font-size: var(--text-xs); overflow-wrap: anywhere; }
  .cq[data-projetando] { align-content: center; block-size: 100vh; padding: 4vh; background: var(--color-bg); gap: 3vh; }
  .cq[data-projetando] .cq-qr { inline-size: min(58vh, 80vw); }
  .cq[data-projetando] .cq-codigo { font-size: clamp(3rem, 8vh, 6rem); }
  .cq[data-projetando] .cq-link { font-size: var(--text-md); }
  .cq-nome { font-size: clamp(1.6rem, 5vh, 3rem); font-weight: 700; letter-spacing: -0.04em; }
  .cq-sair { position: fixed; inset: var(--space-4) var(--space-4) auto auto; }
}
</style>
