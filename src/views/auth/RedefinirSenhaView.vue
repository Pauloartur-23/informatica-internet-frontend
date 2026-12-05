<script setup lang="ts">
/** Abre pelo link do e-mail: escolhe a senha nova e já entra. */
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import FormField from '@/components/forms/FormField.vue'
import FormAlert from '@/components/forms/FormAlert.vue'
import SubmitButton from '@/components/forms/SubmitButton.vue'
import PasswordMeter from '@/components/forms/PasswordMeter.vue'
import { AuthError, useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import * as v from '@/composables/validators'

const props = defineProps<{ uid: string; token: string }>()
const auth = useAuthStore()
const router = useRouter()
const toast = useToast()
const form = reactive({ senha: '', confirma: '' })
const erros = ref<{ senha?: string; confirma?: string }>({})
const geral = ref('')
const linkRuim = ref(false)
const carregando = ref(false)
const pwd = computed(() => form.senha)

async function salvar() {
  geral.value = ''
  const check = v.validate({ senha: v.password(form.senha), confirma: v.confirm(form.confirma, form.senha) })
  erros.value = check.errors
  if (!check.ok) return
  carregando.value = true
  try {
    if (auth.isLoggedIn) auth.logout()
    await auth.redefinirSenha(props.uid, props.token, form.senha)
    toast.show('Senha trocada. Você já entrou.')
    router.push('/turmas')
  } catch (e) {
    const msg = e instanceof AuthError ? e.message : 'Não deu para trocar a senha. Tente de novo.'
    if (e instanceof AuthError && e.field === 'senha') erros.value = { senha: msg }
    else {
      geral.value = msg
      linkRuim.value = /expirou|usado/i.test(msg)
    }
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <SectionHeading as="h1" size="md" reveal="none" eyebrow="Senha nova" title="Escolha sua" highlight="senha" />

    <form class="auth-form" novalidate @submit.prevent="salvar">
      <FormAlert v-if="geral" tone="error">
        {{ geral }}
        <RouterLink v-if="linkRuim" to="/esqueci-senha" class="auth-link">Pedir outro link</RouterLink>
      </FormAlert>
      <FormField v-model="form.senha" label="Senha nova" type="password" autocomplete="new-password" required hint="8 ou mais caracteres, com letras e números." :error="erros.senha">
        <PasswordMeter :value="pwd" />
      </FormField>
      <FormField v-model="form.confirma" label="Repita a senha" type="password" autocomplete="new-password" required :error="erros.confirma" />
      <SubmitButton label="Salvar e entrar" :loading="carregando" />
    </form>
  </div>
</template>
