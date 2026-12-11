<script setup lang="ts">
/** Link de convite (/convite/ABC-123): entra na turma e leva direto para ela. */
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EmptyState from '@/components/kit/EmptyState.vue'
import UiButton from '@/components/kit/UiButton.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import { useTurmasStore } from '@/stores/turmas'
import { errorMessage } from '@/api/errors'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ codigo: string }>()
const router = useRouter()
const turmas = useTurmasStore()
const toast = useToast()
const erro = ref('')

onMounted(async () => {
  try {
    const turma = await turmas.entrar(props.codigo)
    toast.show(`Você está em ${turma.nome}.`)
    router.replace(`/turmas/${turma.id}`)
  } catch (e) {
    erro.value = errorMessage(e)
  }
})
</script>

<template>
  <EmptyState v-if="erro" icon="key" title="Não deu para entrar nessa turma" :text="erro">
    <UiButton label="Ir para minhas turmas" to="/turmas" variant="primary" />
  </EmptyState>
  <div v-else aria-busy="true" class="carregando">
    <p class="label muted">Entrando na turma {{ codigo }}…</p>
    <SkeletonBlock height="12rem" />
  </div>
</template>

<style scoped>
@layer components {
  .carregando { display: grid; gap: var(--space-4); }
}
</style>
