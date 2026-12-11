<script setup lang="ts">
/** 500: erro do servidor, com código de referência para o suporte e "tentar de novo". */
import SystemScreen from '@/components/layout/SystemScreen.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const refCode = `ERR-${Date.now().toString(36).toUpperCase().slice(-6)}`
const when = new Date().toLocaleString('pt-BR')
async function copy() {
  try { await navigator.clipboard.writeText(`${refCode} · ${when} · ${location.href}`); toast.show('Código copiado.', 'success') } catch { toast.show('Copie o código manualmente.', 'error') }
}
const reload = () => location.reload()
</script>

<template>
  <SystemScreen code="500" tone="danger" eyebrow="Erro 500 · Falha no servidor" title="Algo deu errado" highlight="do nosso lado" lead="Não foi nada que você fez. Suas respostas salvas continuam salvas. Tente de novo em instantes.">
    <template #actions>
      <BaseButton label="Tentar de novo" @click="reload" />
      <BaseButton label="Ir para o início" to="/" variant="outline" />
    </template>
    <div class="ref">
      <p class="label muted">Código para o suporte</p>
      <p class="row"><code>{{ refCode }}</code><button type="button" class="copy" @click="copy">Copiar</button></p>
      <p class="muted small">{{ when }}</p>
    </div>
  </SystemScreen>
</template>

<style scoped>
@layer components {
  .ref { display: grid; gap: var(--space-1); padding: var(--space-4); border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); }
  .row { display: flex; align-items: center; gap: var(--space-3); }
  code { font: 600 var(--text-md) / 1 var(--font-mono); letter-spacing: 0.06em; }
  .copy { color: var(--color-accent); font-size: var(--text-sm); text-decoration: underline; text-underline-offset: 0.25em; }
  .small { font-size: var(--text-xs); }
}
</style>
