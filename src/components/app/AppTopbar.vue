<script setup lang="ts">
/** Barra do topo da área logada, na largura toda: menu, marca, trilha, tema e conta. */
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiDropdown, { type MenuItem } from '@/components/kit/UiDropdown.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'
import { useUiStore } from '@/stores/ui'
import { useToast } from '@/composables/useToast'
import { site } from '@/config/site'

defineProps<{ collapsed: boolean }>()
const emit = defineEmits<{ menu: []; collapse: [] }>()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const turmas = useTurmasStore()
const ui = useUiStore()
const toast = useToast()

const crumbs = computed(() => {
  const out: { label: string; to?: string }[] = [{ label: 'Turmas', to: '/turmas' }]
  const id = route.params.id ? Number(route.params.id) : null
  const turma = id ? turmas.lista.find((t) => t.id === id) : null
  if (turma) out.push({ label: turma.nome, to: `/turmas/${turma.id}` })
  const title = route.meta.title
  if (title && title !== 'Minhas turmas' && title !== 'Mural') out.push({ label: title })
  return out
})

const dark = computed(() => ui.theme !== 'light')
const account = computed<MenuItem[]>(() => [
  { label: 'Meu perfil', icon: 'user', to: '/perfil' },
  { label: 'Página inicial do site', icon: 'globe', to: '/', separator: true },
  { label: 'Sair', icon: 'logout', danger: true, action: logout },
])
function logout() {
  auth.logout()
  turmas.limpar()
  toast.show('Você saiu. Até a próxima aula!', 'info')
  router.push('/entrar')
}
</script>

<template>
  <header class="topbar">
    <button type="button" class="icon-btn only-mobile" aria-label="Abrir menu" @click="emit('menu')"><AppIcon name="menu" /></button>
    <button type="button" class="icon-btn only-desktop" :aria-label="collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'" :aria-pressed="collapsed" @click="emit('collapse')"><AppIcon name="menu" /></button>
    <RouterLink to="/turmas" class="brand"><span class="mark" aria-hidden="true">§</span>{{ site.name }}</RouterLink>
    <span class="sep" aria-hidden="true" />

    <nav class="crumbs" aria-label="Trilha">
      <ol>
        <li v-for="(c, i) in crumbs" :key="i">
          <RouterLink v-if="c.to && i < crumbs.length - 1" :to="c.to">{{ c.label }}</RouterLink>
          <span v-else :aria-current="i === crumbs.length - 1 ? 'page' : undefined">{{ c.label }}</span>
        </li>
      </ol>
    </nav>

    <div class="actions">
      <RouterLink to="/" class="icon-btn" aria-label="Página inicial do site" title="Página inicial do site"><AppIcon name="globe" /></RouterLink>
      <button type="button" class="icon-btn" :aria-label="dark ? 'Usar tema claro' : 'Usar tema escuro'" :title="dark ? 'Tema claro' : 'Tema escuro'" @click="ui.toggleTheme()"><AppIcon :name="dark ? 'sun' : 'moon'" /></button>
      <UiDropdown v-if="auth.user" label="Conta" :items="account" class="acc">
        <template #trigger><UserAvatar :name="auth.displayName" size="sm" /></template>
      </UiDropdown>
    </div>
  </header>
</template>

<style scoped>
@layer components {
  .topbar {
    position: sticky; inset-block-start: 0; z-index: var(--z-header);
    display: flex; align-items: center; gap: var(--space-2); block-size: var(--topbar-h); padding: 0 var(--space-4);
    border-block-end: var(--line); background: var(--color-surface);
  }
  .icon-btn { position: relative; display: grid; place-items: center; flex: none; inline-size: 2.75rem; aspect-ratio: 1; border-radius: var(--radius-full); color: var(--color-text-muted); transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui); }
  @media (hover: hover) { .icon-btn:hover { background: color-mix(in srgb, var(--color-accent) 14%, transparent); color: var(--color-accent-text); } }
  .brand { display: flex; align-items: center; gap: var(--space-2); padding-inline: var(--space-2); font: 800 var(--text-lg) / 1 var(--font-display); letter-spacing: -0.03em; white-space: nowrap; }
  .mark { color: var(--color-accent); }
  .sep { inline-size: 1px; block-size: 1.5rem; margin-inline: var(--space-2); background: var(--color-line); }
  .crumbs { flex: 1; min-inline-size: 0; }
  .crumbs ol { display: flex; align-items: center; gap: var(--space-2); overflow: hidden; white-space: nowrap; font-size: var(--text-sm); }
  .crumbs li { display: flex; align-items: center; gap: var(--space-2); min-inline-size: 0; color: var(--color-text-muted); }
  .crumbs li:not(:last-child)::after { content: "/"; opacity: 0.5; }
  .crumbs [aria-current] { color: var(--color-text); font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
  @media (hover: hover) { .crumbs a:hover { color: var(--color-text); } }
  .actions { display: flex; align-items: center; gap: var(--space-1); }
  .acc :deep(.trigger) { position: relative; padding: 0; inline-size: 2.75rem; justify-content: center; border-color: transparent; background: transparent; color: var(--color-text-muted); }
  .only-desktop { display: none; }
  @media (width < 40rem) { .crumbs li:not(:last-child) { display: none; } .sep { display: none; } }
  @media (width >= 64rem) { .only-mobile { display: none; } .only-desktop { display: grid; } }
}
</style>
