<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import FormField from '@/components/forms/FormField.vue'
import FormAlert from '@/components/forms/FormAlert.vue'
import SubmitButton from '@/components/forms/SubmitButton.vue'
import GoogleButton from '@/components/forms/GoogleButton.vue'
import { useEntrarComGoogle } from '@/composables/useEntrarComGoogle'
import { useAuthStore, AuthError } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import * as v from '@/composables/validators'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const google = useEntrarComGoogle()

const form = reactive({ email: '', password: '' })
const errors = ref<Partial<Record<keyof typeof form, string>>>({})
const general = ref('')
const loading = ref(false)

async function submit() {
  general.value = ''
  const check = v.validate({ email: v.email(form.email), password: form.password ? '' : 'Digite sua senha.' })
  errors.value = check.errors
  if (!check.ok) return
  loading.value = true
  try {
    const u = await auth.login(form.email, form.password)
    toast.show(`Bem-vindo de volta, ${(u.name || 'professor').split(' ')[0]}!`)
    const next = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/turmas'
    router.push(next)
  } catch (e) {
    general.value = e instanceof AuthError ? e.message : 'Não foi possível entrar. Tente de novo.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <SectionHeading as="h1" size="md" reveal="none" eyebrow="Entrar" title="Entre na sua sala" lead="Use o e-mail da sua conta ou continue com o Google." />

    <div class="auth-form">
      <FormAlert v-if="google.erro.value" tone="error">{{ google.erro.value }}</FormAlert>
      <GoogleButton :carregando="google.carregando.value" @credencial="google.comCredencial" @erro="google.falhou" />
      <p class="auth-aviso">Ao continuar com o Google, você aceita os <RouterLink to="/termos" target="_blank" class="auth-link">Termos de uso</RouterLink> e a <RouterLink to="/privacidade" target="_blank" class="auth-link">Política de privacidade</RouterLink>.</p>
      <p class="auth-ou">ou com e-mail</p>
    </div>

    <form class="auth-form" novalidate @submit.prevent="submit">
      <FormAlert v-if="general" tone="error">{{ general }}</FormAlert>
      <FormField v-model="form.email" label="E-mail" type="email" autocomplete="email" inputmode="email" required :error="errors.email" />
      <FormField v-model="form.password" label="Senha" type="password" autocomplete="current-password" required :error="errors.password" />
      <RouterLink :to="{ path: '/esqueci-senha', query: form.email ? { email: form.email } : {} }" class="auth-link small">Esqueci minha senha</RouterLink>
      <SubmitButton label="Entrar" :loading="loading" />
    </form>

    <p class="auth-switch">Ainda não tem conta? <RouterLink :to="{ path: '/cadastro', query: route.query }" class="auth-link">Criar conta</RouterLink></p>

  </div>
</template>
