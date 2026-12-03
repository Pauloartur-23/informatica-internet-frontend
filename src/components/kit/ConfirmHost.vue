<script setup lang="ts">
/** Desenha as confirmações pedidas por useConfirm(). Monte uma vez (o AppShell já monta). */
import { computed } from 'vue'
import UiModal from './UiModal.vue'
import UiButton from './UiButton.vue'
import { pending } from '@/composables/useConfirm'

const open = computed({ get: () => !!pending.value, set: (v) => { if (!v) answer(false) } })
function answer(ok: boolean) {
  pending.value?.resolve(ok)
  pending.value = null
}
</script>

<template>
  <UiModal v-model="open" :title="pending?.title ?? ''" size="sm">
    <p v-if="pending?.text" class="muted">{{ pending.text }}</p>
    <template #footer>
      <UiButton :label="pending?.cancelLabel ?? 'Cancelar'" variant="ghost" @click="answer(false)" />
      <UiButton :label="pending?.confirmLabel ?? 'Confirmar'" :variant="pending?.danger ? 'danger' : 'primary'" @click="answer(true)" />
    </template>
  </UiModal>
</template>
