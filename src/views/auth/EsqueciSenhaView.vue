<script setup lang="ts">
/** Pede o link para trocar a senha. A resposta é sempre a mesma (não revela se o e-mail tem conta). */
import { ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import FormField from '@/components/forms/FormField.vue'
import FormAlert from '@/components/forms/FormAlert.vue'
import SubmitButton from '@/components/forms/SubmitButton.vue'
import { AuthError, useAuthStore } from '@/stores/auth'
import * as v from '@/composables/validators'

const auth = useAuthStore()
const route = useRoute()
const email = ref(typeof route.query.email === 'string' ? route.query.email : '')
const erro = ref('')
const geral = ref('')
const enviado = ref(false)
const carregando = ref(false)

async function enviar() {
  geral.value = ''
  erro.value = v.email(email.value)
  if (erro.value) return
  carregando.value = true
  try {
    await auth.pedirTrocaDeSenha(email.value)
    enviado.value = true
  } catch (e) {
    geral.value = e instanceof AuthError ? e.message : 'Não deu para enviar agora. Tente de novo.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <SectionHeading as="h1" size="md" reveal="none" eyebrow="Esqueci minha senha" title="Vamos criar uma" highlight="nova" />

    <div v-if="enviado" class="auth-form" role="status">
      <FormAlert tone="success">
        Se <strong>{{ email }}</strong> tiver conta, chega um e-mail com um link para trocar a senha. O link vale por 2 horas.
      </FormAlert>
      <p class="auth-switch">Não chegou? Olhe o spam ou <button type="button" class="auth-link" @click="enviado = false">tente de novo</button>.</p>
    </div>

    <form v-else class="auth-form" novalidate @submit.prevent="enviar">
      <p class="auth-switch">Digite o e-mail da sua conta. Mandamos um link para você escolher uma senha nova.</p>
      <FormAlert v-if="geral" tone="error">{{ geral }}</FormAlert>
      <FormField v-model="email" label="E-mail" type="email" autocomplete="email" inputmode="email" required :error="erro" />
      <SubmitButton label="Mandar o link" :loading="carregando" />
    </form>

    <p class="auth-switch">Lembrou? <RouterLink to="/entrar" class="auth-link">Voltar para entrar</RouterLink></p>
  </div>
</template>
