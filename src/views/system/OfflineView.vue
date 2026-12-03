<script setup lang="ts">
/**
 * Sem conexão: mostra o estado ao vivo (navigator.onLine) e volta para a página anterior quando a rede volta.
 * O App também avisa com um toast quando a conexão cai ou volta, em qualquer página.
 */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SystemScreen from '@/components/layout/SystemScreen.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { useOnline } from '@/composables/useOnline'

const online = useOnline()
const route = useRoute()
const router = useRouter()
const back = computed(() => (typeof route.query.de === 'string' && route.query.de.startsWith('/') ? route.query.de : '/'))
function retry() { if (online.value) router.push(back.value); else location.reload() }
</script>

<template>
  <SystemScreen :tone="online ? 'success' : 'accent'" :eyebrow="online ? 'Conexão de volta' : 'Sem internet'" :title="online ? 'Tudo certo,' : 'Você está'" :highlight="online ? 'pode seguir' : 'offline'" :lead="online ? 'A conexão voltou. Continue de onde parou.' : 'Confira o Wi-Fi ou os dados móveis. O que você já abriu continua aqui; o resto carrega quando a rede voltar.'">
    <template #icon>
      <span class="status" :data-on="online || undefined" role="status"><AppIcon :name="online ? 'globe' : 'wifiOff'" /> {{ online ? 'Online' : 'Offline' }}</span>
    </template>
    <template #actions>
      <BaseButton :label="online ? 'Continuar' : 'Tentar de novo'" @click="retry" />
    </template>
    <ul v-if="!online" class="tips muted">
      <li>Desligue e ligue o modo avião.</li>
      <li>Se estiver numa rede pública, abra qualquer site para aceitar os termos.</li>
      <li>Ainda nada? Pode ser o nosso lado: veja o <RouterLink to="/500">status</RouterLink>.</li>
    </ul>
  </SystemScreen>
</template>

<style scoped>
@layer components {
  .status { display: inline-flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-3); border: var(--line); border-radius: var(--radius-full); font: 600 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; }
  .status[data-on] { border-color: var(--color-success); color: var(--color-success); }
  .tips { display: grid; gap: var(--space-2); padding-inline-start: 1.1em; font-size: var(--text-sm); }
  .tips a { color: var(--color-accent); }
}
</style>
