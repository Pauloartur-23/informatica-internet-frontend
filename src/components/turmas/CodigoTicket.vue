<script setup lang="ts">
/** O código da turma em letra grande, como um ingresso destacável: copiar código ou link de convite. */
import { ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import ConviteQr from './ConviteQr.vue'
import { linkConvite } from '@/composables/turma'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ codigo: string; compact?: boolean; nome?: string }>()
const qr = ref(false)
const toast = useToast()
const copiado = ref<'codigo' | 'link' | ''>('')

async function copiar(o: 'codigo' | 'link') {
  const texto = o === 'codigo' ? props.codigo : linkConvite(props.codigo)
  try {
    await navigator.clipboard.writeText(texto)
    copiado.value = o
    toast.show(o === 'codigo' ? 'Código copiado.' : 'Link de convite copiado.')
    setTimeout(() => (copiado.value = ''), 2000)
  } catch {
    toast.show('Não deu para copiar. Selecione e copie à mão.', 'error')
  }
}
</script>

<template>
  <div class="ticket" :data-compact="compact || undefined">
    <p class="label muted">Código da turma</p>
    <p class="code" translate="no">{{ codigo }}</p>
    <div class="acts">
      <button type="button" class="act volume volume--linha" @click="copiar('codigo')"><AppIcon :name="copiado === 'codigo' ? 'check' : 'copy'" /> Copiar código</button>
      <button type="button" class="act volume volume--linha" @click="copiar('link')"><AppIcon :name="copiado === 'link' ? 'check' : 'link'" /> Copiar convite</button>
      <button type="button" class="act volume volume--linha" @click="qr = true"><AppIcon name="qr" /> QR Code</button>
    </div>
    <ConviteQr v-model="qr" :codigo="codigo" :nome="nome" />
  </div>
</template>

<style scoped>
@layer components {
  .ticket {
    position: relative; display: grid; gap: var(--space-3); padding: var(--space-6) var(--space-6) var(--space-4);
    border: 1px dashed color-mix(in oklch, var(--color-accent) 55%, transparent); border-radius: var(--radius-md);
    background: color-mix(in oklch, var(--color-accent) 6%, var(--color-surface));
  }
  /* Picotes do ingresso */
  .ticket::before, .ticket::after {
    content: ""; position: absolute; inset-block-start: 50%; inline-size: 1.1rem; aspect-ratio: 1; border-radius: 50%;
    background: var(--color-bg); translate: 0 -50%;
  }
  .ticket::before { inset-inline-start: -0.6rem; }
  .ticket::after { inset-inline-end: -0.6rem; }
  .code { font: 600 clamp(2rem, 1.4rem + 2.6vw, 3.25rem) / 1 var(--font-mono); letter-spacing: 0.08em; color: var(--color-accent-text); }
  .ticket[data-compact] .code { font-size: var(--text-xl); }
  .acts { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-4); padding-block-start: var(--space-3); border-block-start: var(--line); }
  .act { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.75rem; padding: 0 var(--space-4); border-radius: var(--radius-md); font-size: var(--text-sm); font-weight: 600; }
}
</style>
