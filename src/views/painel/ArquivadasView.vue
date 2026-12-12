<script setup lang="ts">
/** Turmas arquivadas: ficam fora do início, mas dá para abrir e (quem dá aula) restaurar. */
import { onMounted, ref } from 'vue'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import UiButton from '@/components/kit/UiButton.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import TurmaCard from '@/components/turmas/TurmaCard.vue'
import { turmasApi, type Turma } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useTurmasStore } from '@/stores/turmas'
import { useToast } from '@/composables/useToast'
import './painel.css'

const turmas = useTurmasStore()
const toast = useToast()
const lista = ref<Turma[]>([])
const carregando = ref(true)
const erro = ref('')
const restaurando = ref<number | null>(null)

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    lista.value = (await turmasApi.listar(true)).filter((t) => t.arquivada)
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

async function restaurar(t: Turma) {
  restaurando.value = t.id
  try {
    await turmasApi.atualizar(t.id, { arquivada: false })
    lista.value = lista.value.filter((x) => x.id !== t.id)
    turmas.carregar(true)
    toast.show(`${t.nome} voltou para o início.`, 'success')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    restaurando.value = null
  }
}
</script>

<template>
  <div class="painel">
    <PaginaTopo title="Turmas arquivadas" text="Turmas que já acabaram. Elas saem do início, mas tudo continua guardado." />

    <ApiStatus :error="erro" @retry="carregar" />
    <div v-if="carregando" class="painel-grade" aria-busy="true">
      <SkeletonBlock v-for="i in 3" :key="i" height="15rem" />
    </div>
    <div v-else-if="lista.length" class="painel-grade">
      <div v-for="(t, i) in lista" :key="t.id" class="arquivada">
        <TurmaCard :turma="t" :index="i" />
        <UiButton v-if="t.papel === 'professor'" label="Restaurar turma" icon="refresh" :loading="restaurando === t.id" @click="restaurar(t)" />
      </div>
    </div>
    <EmptyState v-else-if="!erro" icon="archive" title="Nenhuma turma arquivada" text="Quando você arquivar uma turma nos ajustes dela, ela aparece aqui." />
  </div>
</template>

<style scoped>
@layer components {
  .arquivada { display: grid; gap: var(--space-2); align-content: start; }
  .arquivada :deep(.tcard) { opacity: 0.85; }
}
</style>
