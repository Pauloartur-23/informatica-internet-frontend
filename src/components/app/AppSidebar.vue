<script setup lang="ts">
/**
 * Sidebar da área logada: marca, navegação, turmas em que dou aula e turmas em que estudo.
 * `collapsed` mostra só ícones e as iniciais das turmas (desktop). No celular ela fica dentro de um drawer.
 */
import { computed, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { appNav } from '@/config/app'
import { site } from '@/config/site'
import { useAuthStore } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'
import { turmaHue } from '@/composables/turma'

defineProps<{ collapsed?: boolean }>()
const emit = defineEmits<{ navigate: [] }>()
const route = useRoute()
const auth = useAuthStore()
const turmas = useTurmasStore()
onMounted(() => turmas.carregar())

const turmaAtual = computed(() => (route.params.id ? Number(route.params.id) : null))
const grupos = computed(() => [
  { id: 'ensino', label: 'Dou aula', lista: turmas.ensino },
  { id: 'estudo', label: 'Estudo', lista: turmas.estudo },
].filter((g) => g.lista.length))
const sigla = (nome: string) => nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
</script>

<template>
  <div class="sidebar" :data-collapsed="collapsed || undefined">
    <RouterLink to="/turmas" class="brand" @click="emit('navigate')">
      <span class="mark" aria-hidden="true">§</span><span class="hide-c">{{ site.name }}</span>
    </RouterLink>

    <nav class="nav" aria-label="Turmas" data-lenis-prevent>
      <ul role="list">
        <li v-for="item in appNav" :key="item.to">
          <RouterLink
            :to="item.to"
            class="link"
            :aria-current="route.path === item.to ? 'page' : undefined"
            :title="collapsed ? item.label : undefined"
            @click="emit('navigate')"
          >
            <AppIcon :name="item.icon" /><span class="hide-c grow truncate">{{ item.label }}</span>
          </RouterLink>
        </li>
      </ul>

      <section v-for="g in grupos" :key="g.id" class="group">
        <p class="group-label hide-c">{{ g.label }}</p>
        <ul role="list">
          <li v-for="t in g.lista" :key="t.id">
            <RouterLink
              :to="`/turmas/${t.id}`"
              class="link"
              :aria-current="turmaAtual === t.id ? 'page' : undefined"
              :title="collapsed ? t.nome : undefined"
              @click="emit('navigate')"
            >
              <span class="chip" :style="{ '--h': turmaHue(t) }" aria-hidden="true">{{ sigla(t.nome) }}</span>
              <span class="hide-c grow truncate">{{ t.nome }}</span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </nav>

    <RouterLink v-if="auth.user" to="/perfil" class="me" @click="emit('navigate')">
      <UserAvatar :name="auth.displayName" size="sm" />
      <span class="hide-c me-text"><strong class="truncate">{{ auth.displayName }}</strong><span class="truncate muted">{{ auth.user.email }}</span></span>
    </RouterLink>
  </div>
</template>

<style scoped>
@layer components {
  .sidebar { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: var(--space-4); block-size: 100%; padding: var(--space-4) var(--space-3); }
  .brand { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-2); font: 800 var(--text-lg) / 1 var(--font-display); letter-spacing: -0.03em; white-space: nowrap; }
  .mark { color: var(--color-accent); font-family: var(--font-serif); font-style: italic; font-weight: 400; font-size: 1.5rem; }
  .grow { flex: 1; text-align: start; }
  .nav { display: grid; align-content: start; gap: var(--space-6); overflow-y: auto; margin-inline: calc(var(--space-3) * -1); padding-inline: var(--space-3); scrollbar-width: thin; }
  .group { display: grid; gap: var(--space-2); }
  .group-label { padding-inline: var(--space-2); color: var(--color-text-muted); font: 500 var(--text-xs) / 1.3 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; }
  ul { display: grid; gap: 1px; }
  .link {
    position: relative; display: flex; align-items: center; gap: var(--space-3); min-block-size: 2.4rem; padding: 0 var(--space-2);
    border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: var(--text-sm); font-weight: 500;
    transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui);
  }
  .link[aria-current="page"] { background: var(--color-surface-2); color: var(--color-text); }
  .link[aria-current="page"]::before { content: ""; position: absolute; inset: 0.5rem auto 0.5rem calc(var(--space-3) * -1); inline-size: 3px; border-radius: 0 3px 3px 0; background: var(--color-accent); }
  @media (hover: hover) { .link:hover { background: var(--color-surface); color: var(--color-text); } }
  .chip {
    display: grid; place-items: center; flex: none; inline-size: 1.7rem; aspect-ratio: 1; border-radius: var(--radius-sm);
    background: oklch(40% 0.08 var(--h)); color: oklch(92% 0.05 var(--h)); font: 600 0.65rem / 1 var(--font-mono); letter-spacing: 0.04em;
  }
  .me { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-2); border: var(--line); border-radius: var(--radius-md); }
  .me-text { display: grid; min-inline-size: 0; font-size: var(--text-xs); }
  .me-text strong { font-size: var(--text-sm); }

  .sidebar[data-collapsed] { padding-inline: var(--space-2); justify-items: center; }
  .sidebar[data-collapsed] .hide-c { display: none; }
  .sidebar[data-collapsed] .nav { margin: 0; padding: 0; }
  .sidebar[data-collapsed] .link { justify-content: center; inline-size: 2.6rem; padding: 0; }
  .sidebar[data-collapsed] .link[aria-current="page"]::before { inset-inline-start: -0.5rem; }
  .sidebar[data-collapsed] .me { border: 0; padding: 0; }
}
</style>
