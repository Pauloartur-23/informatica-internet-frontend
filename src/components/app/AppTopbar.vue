<script setup lang="ts">
/** Barra do topo da área logada, na largura toda: menu, marca, trilha, notificações, apps, tema e conta. */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiDropdown, { type MenuItem } from '@/components/kit/UiDropdown.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'
import { useUiStore } from '@/stores/ui'
import { useToast } from '@/composables/useToast'
import { site } from '@/config/site'
import { atividadesApi, type Atividade } from '@/api/sala'
import { relative } from '@/composables/format'
import { tipoLabel } from '@/composables/turma'

defineProps<{ collapsed: boolean }>()
const emit = defineEmits<{ menu: []; collapse: [] }>()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const turmas = useTurmasStore()
const ui = useUiStore()
const toast = useToast()

const crumbs = computed(() => {
  const out: { label: string; to?: string }[] = [{ label: 'Início', to: '/turmas' }]
  const id = route.params.id ? Number(route.params.id) : null
  const turma = id ? turmas.lista.find((t) => t.id === id) : null
  if (turma) out.push({ label: turma.nome, to: `/turmas/${turma.id}` })
  const title = route.meta.title
  if (title && title !== 'Minhas turmas' && title !== 'Mural') out.push({ label: title })
  return out
})

const dark = computed(() => ui.theme !== 'light')
const account = computed<MenuItem[]>(() => [
  { label: 'Configurações', icon: 'settings', to: '/configuracoes' },
  { label: 'Página inicial do site', icon: 'globe', to: '/', separator: true },
  { label: 'Sair', icon: 'logout', danger: true, action: logout },
])
/* Notificações: por enquanto, os prazos dos próximos 7 dias */
const avisosAbertos = ref(false)
const notificacoes = ref<Atividade[]>([])
const sino = ref<HTMLElement | null>(null)
async function carregarNotificacoes() {
  try {
    const agora = Date.now()
    const semana = agora + 7 * 864e5
    notificacoes.value = (await atividadesApi.listar({ status: 'publicada' }))
      .filter((a) => a.prazo && a.tipo !== 'material' && +new Date(a.prazo) > agora && +new Date(a.prazo) < semana)
      .sort((a, b) => a.prazo!.localeCompare(b.prazo!))
      .slice(0, 6)
  } catch {
    notificacoes.value = []
  }
}
function fora(e: Event) {
  if (avisosAbertos.value && sino.value && !sino.value.contains(e.target as Node)) avisosAbertos.value = false
}
function tecla(e: KeyboardEvent) {
  if (e.key === 'Escape') avisosAbertos.value = false
}
onMounted(() => {
  if (auth.user) { carregarNotificacoes(); turmas.carregar() }
  document.addEventListener('pointerdown', fora)
  document.addEventListener('keydown', tecla)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', fora)
  document.removeEventListener('keydown', tecla)
})
function abrirAvisos() {
  avisosAbertos.value = !avisosAbertos.value
  if (avisosAbertos.value) carregarNotificacoes()
}
function emBreve() {
  toast.show('Os atalhos de apps chegam em breve.', 'info')
}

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
      <div ref="sino" class="sino">
        <button type="button" class="icon-btn" aria-label="Notificações" title="Notificações" :aria-expanded="avisosAbertos" aria-controls="painel-avisos" @click="abrirAvisos">
          <AppIcon name="bell" /><span v-if="notificacoes.length" class="ponto" aria-hidden="true" />
        </button>
        <Transition name="pop">
          <div v-if="avisosAbertos" id="painel-avisos" class="avisos" role="dialog" aria-label="Notificações">
            <p class="avisos-titulo">Notificações</p>
            <ul v-if="notificacoes.length" role="list" class="avisos-lista">
              <li v-for="a in notificacoes" :key="a.id">
                <RouterLink :to="`/turmas/${a.turma}/atividades/${a.id}`" class="aviso" @click="avisosAbertos = false">
                  <span class="aviso-ico" aria-hidden="true"><AppIcon name="clock" /></span>
                  <span class="aviso-texto"><strong>{{ a.titulo }}</strong><span>{{ tipoLabel[a.tipo] }} · {{ a.turma_nome }} · vence {{ relative(a.prazo!) }}</span></span>
                </RouterLink>
              </li>
            </ul>
            <p v-else class="avisos-vazio">Nada por aqui. Prazos da semana aparecem neste lugar.</p>
            <RouterLink to="/a-fazer" class="avisos-mais" @click="avisosAbertos = false">Ver tudo em A fazer</RouterLink>
          </div>
        </Transition>
      </div>
      <button type="button" class="icon-btn" aria-label="Apps" title="Apps" @click="emBreve"><AppIcon name="apps" /></button>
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
  .sino { position: relative; }
  .ponto { position: absolute; inset: 0.6rem 0.65rem auto auto; inline-size: 0.5rem; aspect-ratio: 1; border-radius: 1px; background: var(--color-accent); box-shadow: 0 0 0 2px var(--color-surface); }
  .avisos {
    position: absolute; inset: calc(100% + var(--space-2)) 0 auto auto; z-index: var(--z-dropdown, 40);
    display: grid; gap: var(--space-2); inline-size: min(22rem, calc(100vw - 2rem)); padding: var(--space-3);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); box-shadow: var(--shadow-pop, 0 18px 40px -20px oklch(0% 0 0 / 0.5));
  }
  .avisos-titulo { padding: var(--space-1) var(--space-2); font-weight: 700; }
  .avisos-lista { display: grid; gap: 2px; }
  .aviso { display: flex; gap: var(--space-3); padding: var(--space-2); border-radius: var(--radius-sm); color: inherit; text-decoration: none; }
  @media (hover: hover) { .aviso:hover { background: color-mix(in srgb, var(--color-accent) 10%, transparent); } }
  .aviso-ico { display: grid; place-items: center; flex: none; inline-size: 2rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-accent) 16%, transparent); color: var(--color-accent-text); }
  .aviso-texto { display: grid; min-inline-size: 0; font-size: var(--text-sm); }
  .aviso-texto span { color: var(--color-text-muted); font-size: var(--text-xs); }
  .avisos-vazio { padding: var(--space-3) var(--space-2); color: var(--color-text-muted); font-size: var(--text-sm); }
  .avisos-mais { padding: var(--space-2); border-block-start: var(--line); color: var(--color-accent-text); font-size: var(--text-sm); font-weight: 600; text-align: center; }
  .pop-enter-active, .pop-leave-active { transition: opacity var(--dur-fast) var(--ease-ui), translate var(--dur-fast) var(--ease-soft); }
  .pop-enter-from, .pop-leave-to { opacity: 0; translate: 0 -4px; }
  .only-desktop { display: none; }
  @media (width < 40rem) {
    .topbar { gap: 0; padding-inline: var(--space-2); }
    .crumbs { display: none; }
    .actions { margin-inline-start: auto; }
    .sep { display: none; }
    .icon-btn, .acc :deep(.trigger) { inline-size: 2.4rem; }
    .brand { padding-inline: var(--space-1); }
  }
  @media (width >= 64rem) { .only-mobile { display: none; } .only-desktop { display: grid; } }
}
</style>
