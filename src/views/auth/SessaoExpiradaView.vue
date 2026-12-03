<script setup lang="ts">
/**
 * Sessão expirada: encerra a sessão ao abrir e oferece entrar de novo voltando para onde a pessoa estava (?de=).
 * Use com router.push({ path: '/sessao-expirada', query: { de: rota } }) quando a API devolver 401.
 */
import { computed, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const from = computed(() => (typeof route.query.de === 'string' && route.query.de.startsWith('/') ? route.query.de : ''))
const loginPath = computed(() => (from.value ? `/entrar?redirect=${encodeURIComponent(from.value)}` : '/entrar'))
onMounted(() => auth.expire())
</script>

<template>
  <div class="auth-page">
    <SectionHeading as="h1" size="md" reveal="none" eyebrow="Por segurança" title="Sua sessão" highlight="expirou">
      <template #lead>Ficou um tempo sem atividade, então saímos da sua conta. Nada do que estava salvo se perdeu.</template>
    </SectionHeading>
    <BaseButton label="Entrar de novo" :to="loginPath" />
    <p v-if="from" class="auth-switch">Depois de entrar, você volta para <code>{{ from }}</code>.</p>
    <RouterLink to="/" class="auth-back">← Ir para o início</RouterLink>
  </div>
</template>
