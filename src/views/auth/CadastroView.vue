<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import FormField from '@/components/forms/FormField.vue'
import FormAlert from '@/components/forms/FormAlert.vue'
import SubmitButton from '@/components/forms/SubmitButton.vue'
import GoogleButton from '@/components/forms/GoogleButton.vue'
import { useEntrarComGoogle } from '@/composables/useEntrarComGoogle'
import PasswordMeter from '@/components/forms/PasswordMeter.vue'
import { useAuthStore, AuthError } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import * as v from '@/composables/validators'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const google = useEntrarComGoogle()

const form = reactive({ name: '', email: '', password: '', confirm: '' })
const terms = ref(false)
const errors = ref<Partial<Record<keyof typeof form | 'terms', string>>>({})
const general = ref('')
const loading = ref(false)
const pwd = computed(() => form.password)

async function submit() {
  general.value = ''
  const check = v.validate({
    name: v.required(form.name, 'O nome'),
    email: v.email(form.email),
    password: v.password(form.password),
    confirm: v.confirm(form.confirm, form.password),
    terms: terms.value ? '' : 'Aceite os Termos de uso e a Política de privacidade para continuar.',
  })
  errors.value = check.errors
  if (!check.ok) return
  loading.value = true
  try {
    const u = await auth.register({ name: form.name, email: form.email, password: form.password, aceitoTermos: terms.value })
    toast.show(`Conta criada. Bem-vindo, ${(u.name || '').split(' ')[0] || 'à Sala'}!`)
    const next = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/turmas'
    router.push(next)
  } catch (e) {
    if (e instanceof AuthError && e.field) errors.value = { ...errors.value, [e.field === 'aceito_termos' ? 'terms' : e.field]: e.message }
    else general.value = e instanceof AuthError ? e.message : 'Não foi possível criar a conta.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <SectionHeading as="h1" size="md" reveal="none" eyebrow="Cadastro" title="Crie sua conta" lead="É de graça e leva um minuto. Depois é só criar a turma ou digitar um código." />

    <div class="auth-form">
      <FormAlert v-if="google.erro.value" tone="error">{{ google.erro.value }}</FormAlert>
      <GoogleButton :carregando="google.carregando.value" @credencial="google.comCredencial" @erro="google.falhou" />
      <p class="auth-aviso">Ao continuar com o Google, você aceita os <RouterLink to="/termos" target="_blank" class="auth-link">Termos de uso</RouterLink> e a <RouterLink to="/privacidade" target="_blank" class="auth-link">Política de privacidade</RouterLink>.</p>
      <p class="auth-ou">ou com e-mail</p>
    </div>

    <form class="auth-form" novalidate @submit.prevent="submit">
      <FormAlert v-if="general" tone="error">{{ general }}</FormAlert>
      <FormField v-model="form.name" label="Nome completo" autocomplete="name" required :error="errors.name" />
      <FormField v-model="form.email" label="E-mail" type="email" autocomplete="email" inputmode="email" required :error="errors.email" />
      <FormField v-model="form.password" label="Senha" type="password" autocomplete="new-password" required hint="8 ou mais caracteres, com letras e números." :error="errors.password">
        <PasswordMeter :value="pwd" />
      </FormField>
      <FormField v-model="form.confirm" label="Repita a senha" type="password" autocomplete="new-password" required :error="errors.confirm" />

      <div class="check" :data-invalid="!!errors.terms">
        <input id="terms" v-model="terms" type="checkbox" :aria-invalid="!!errors.terms" :aria-describedby="errors.terms ? 'terms-err' : undefined" />
        <label for="terms">
          Li e aceito os <RouterLink to="/termos" target="_blank" class="auth-link">Termos de uso</RouterLink> e a
          <RouterLink to="/privacidade" target="_blank" class="auth-link">Política de privacidade</RouterLink>.
          Meu nome e e-mail aparecem para as turmas em que eu entrar.
        </label>
        <p v-if="errors.terms" id="terms-err" class="check-error" role="alert">{{ errors.terms }}</p>
      </div>

      <SubmitButton label="Criar conta" :loading="loading" />
    </form>

    <p class="auth-switch">Já tem conta? <RouterLink :to="{ path: '/entrar', query: route.query }" class="auth-link">Entrar</RouterLink></p>
  </div>
</template>
