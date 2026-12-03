<script setup lang="ts">
/** 403: logado, mas sem permissão. Pedir acesso avisa o admin (no mock, só um toast). */
import { ref } from 'vue'
import SystemScreen from '@/components/layout/SystemScreen.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'

const toast = useToast()
const auth = useAuthStore()
const asked = ref(false)
function ask() { asked.value = true; toast.show('Pedido enviado. Você recebe um e-mail quando liberarem.', 'success') }
</script>

<template>
  <SystemScreen code="403" eyebrow="Erro 403 · Sem permissão" title="Esta área é" highlight="restrita" lead="Sua conta não tem acesso a esta página. Quem administra o workspace pode liberar.">
    <template #actions>
      <BaseButton :label="auth.isLoggedIn ? 'Voltar ao painel' : 'Entrar com outra conta'" :to="auth.isLoggedIn ? '/app' : '/entrar'" />
      <BaseButton :label="asked ? 'Pedido enviado' : 'Pedir acesso'" variant="outline" @click="!asked && ask()" />
    </template>
  </SystemScreen>
</template>
