<script setup lang="ts">
/** 403: logado, mas sem permissão (ex.: aluno abrindo o editor). Leva de volta às turmas. */
import SystemScreen from '@/components/layout/SystemScreen.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <SystemScreen code="403" eyebrow="Erro 403 · Sem permissão" title="Esta parte é" highlight="do professor" lead="Sua conta não pode abrir esta página. Se você acha que devia, fale com o professor da turma.">
    <template #actions>
      <BaseButton :label="auth.isLoggedIn ? 'Voltar às minhas turmas' : 'Entrar'" :to="auth.isLoggedIn ? '/turmas' : '/entrar'" />
      <BaseButton v-if="auth.isLoggedIn" label="Entrar com outra conta" variant="outline" to="/entrar" />
    </template>
  </SystemScreen>
</template>
