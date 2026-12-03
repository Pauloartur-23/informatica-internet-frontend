<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import UiModal from '@/components/kit/UiModal.vue'
import UiButton from '@/components/kit/UiButton.vue'
import { useTurmasStore } from '@/stores/turmas'
import { errorMessage } from '@/api/errors'
import { useToast } from '@/composables/useToast'

const open = defineModel<boolean>({ default: false })
const router = useRouter()
const turmas = useTurmasStore()
const toast = useToast()
const codigo = ref('')
const erro = ref('')
const entrando = ref(false)

watch(open, () => {
  codigo.value = ''
  erro.value = ''
})

/** Mantém só letras e números e coloca o hífen no meio: abc123 → ABC-123. */
function formatar(e: Event) {
  const bruto = (e.target as HTMLInputElement).value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
  codigo.value = bruto.length > 3 ? `${bruto.slice(0, 3)}-${bruto.slice(3)}` : bruto
}

async function entrar() {
  if (codigo.value.replace('-', '').length !== 6) {
    erro.value = 'O código tem 6 letras ou números, como ABC-123.'
    return
  }
  entrando.value = true
  erro.value = ''
  try {
    const turma = await turmas.entrar(codigo.value)
    open.value = false
    toast.show(`Você entrou em ${turma.nome}.`)
    router.push(`/turmas/${turma.id}`)
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    entrando.value = false
  }
}
</script>

<template>
  <UiModal v-model="open" title="Entrar com código" description="Peça o código para o professor. Ele fica na página da turma." size="sm">
    <form id="entrar-turma" class="form" novalidate @submit.prevent="entrar">
      <label class="ui-label" for="codigo">Código da turma</label>
      <input
        id="codigo"
        :value="codigo"
        class="ui-input code"
        inputmode="text"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        placeholder="ABC-123"
        :aria-invalid="!!erro"
        aria-describedby="codigo-err"
        @input="formatar"
      />
      <p v-if="erro" id="codigo-err" class="ui-error" role="alert">{{ erro }}</p>
    </form>
    <template #footer>
      <UiButton label="Cancelar" variant="ghost" @click="open = false" />
      <UiButton label="Entrar na turma" variant="primary" :loading="entrando" @click="entrar" />
    </template>
  </UiModal>
</template>

<style scoped>
@layer components {
  .form { display: grid; gap: var(--space-2); }
  .code { min-block-size: 4rem; font: 600 var(--text-xl) / 1 var(--font-mono); letter-spacing: 0.14em; text-align: center; text-transform: uppercase; }
}
</style>
