<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import UiModal from '@/components/kit/UiModal.vue'
import UiButton from '@/components/kit/UiButton.vue'
import FormAlert from '@/components/forms/FormAlert.vue'
import CorPicker from './CorPicker.vue'
import { useTurmasStore } from '@/stores/turmas'
import { ApiError, errorMessage } from '@/api/errors'
import { useToast } from '@/composables/useToast'
import { MATIZES } from '@/composables/turma'

const open = defineModel<boolean>({ default: false })
const router = useRouter()
const turmas = useTurmasStore()
const toast = useToast()

const vazio = () => ({ nome: '', materia: '', descricao: '', cor: String(MATIZES[Math.floor(Math.random() * MATIZES.length)]) })
const form = reactive(vazio())
const erroNome = ref('')
const erro = ref('')
const salvando = ref(false)

watch(open, (v) => {
  if (v) Object.assign(form, vazio())
  erroNome.value = ''
  erro.value = ''
})

async function criar() {
  erroNome.value = form.nome.trim() ? '' : 'Dê um nome para a turma.'
  if (erroNome.value) return
  salvando.value = true
  erro.value = ''
  try {
    const turma = await turmas.criar({ ...form, nome: form.nome.trim() })
    open.value = false
    toast.show(`Turma criada. O código é ${turma.codigo}.`)
    router.push(`/turmas/${turma.id}`)
  } catch (e) {
    if (e instanceof ApiError && e.fields.nome) erroNome.value = e.fields.nome
    else erro.value = errorMessage(e)
  } finally {
    salvando.value = false
  }
}
</script>

<template>
  <UiModal v-model="open" title="Criar turma" description="Você vira o professor e recebe um código para os alunos entrarem.">
    <form id="criar-turma" class="form" novalidate @submit.prevent="criar">
      <FormAlert v-if="erro" tone="error">{{ erro }}</FormAlert>
      <div class="ui-field">
        <label class="ui-label" for="t-nome">Nome da turma</label>
        <input id="t-nome" v-model="form.nome" class="ui-input" maxlength="120" placeholder="Ex.: 3º B · Desenvolvimento Web" :aria-invalid="!!erroNome" aria-describedby="t-nome-err" required />
        <p v-if="erroNome" id="t-nome-err" class="ui-error" role="alert">{{ erroNome }}</p>
      </div>
      <div class="ui-field">
        <label class="ui-label" for="t-materia">Matéria <span class="muted">(opcional)</span></label>
        <input id="t-materia" v-model="form.materia" class="ui-input" maxlength="120" placeholder="Ex.: JavaScript" />
      </div>
      <div class="ui-field">
        <label class="ui-label" for="t-desc">Descrição <span class="muted">(opcional)</span></label>
        <textarea id="t-desc" v-model="form.descricao" class="ui-textarea" rows="3" placeholder="O que a turma vai estudar, horários, combinados…" />
      </div>
      <CorPicker v-model="form.cor" />
    </form>
    <template #footer>
      <UiButton label="Cancelar" variant="ghost" @click="open = false" />
      <UiButton label="Criar turma" variant="primary" :loading="salvando" @click="criar" />
    </template>
  </UiModal>
</template>

<style scoped>
@layer components {
  .form { display: grid; gap: var(--space-4); }
}
</style>
