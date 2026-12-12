<script setup lang="ts">
/**
 * Sidebar da área logada (embaixo da topbar): as páginas principais e, depois do divisor, arquivadas e configurações.
 * `collapsed` mostra só os ícones (desktop). No celular ela fica dentro de um drawer.
 */
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import { appNav, appNavFim, type AppNavItem } from '@/config/app'

defineProps<{ collapsed?: boolean }>()
const emit = defineEmits<{ navigate: [] }>()
const route = useRoute()

/** "Turmas" também fica marcada dentro de uma turma. */
function ativo(item: AppNavItem) {
  if (route.path === item.to) return true
  return item.to === '/turmas/todas' && !!route.params.id
}
const blocos = [appNav, appNavFim]
</script>

<template>
  <div class="sidebar" :data-collapsed="collapsed || undefined">
    <nav class="nav" aria-label="Área logada" data-lenis-prevent>
      <template v-for="(bloco, b) in blocos" :key="b">
        <hr v-if="b > 0" class="divisor" />
        <ul role="list">
          <li v-for="item in bloco" :key="item.to">
            <RouterLink
              :to="item.to"
              class="link"
              :aria-current="ativo(item) ? 'page' : undefined"
              :title="collapsed ? item.label : undefined"
              @click="emit('navigate')"
            >
              <AppIcon :name="item.icon" /><span class="hide-c grow">{{ item.label }}</span>
            </RouterLink>
          </li>
        </ul>
      </template>
    </nav>
  </div>
</template>

<style scoped>
@layer components {
  .sidebar { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); block-size: 100%; padding: var(--space-4) var(--space-3); }
  .divisor { margin: 0 var(--space-2); border: 0; border-block-start: var(--line); }
  .grow { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: start; }
  .nav { display: grid; align-content: start; gap: var(--space-3); overflow-y: auto; margin-inline: calc(var(--space-3) * -1); padding-inline: var(--space-3); scrollbar-width: thin; }
  ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .nav > * { min-inline-size: 0; }
  .link {
    position: relative; display: flex; align-items: center; gap: var(--space-4); min-block-size: 2.9rem; padding: 0 var(--space-4);
    border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: var(--text-md); font-weight: 600;
    transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui);
  }
  .link :deep(svg) { inline-size: 1.3rem; flex: none; }
  /* Página atual: faixa azul clarinha de cantos retos, com um traço à esquerda */
  .link[aria-current="page"] { background: color-mix(in srgb, var(--color-accent) 18%, transparent); color: var(--color-accent-text); box-shadow: inset 3px 0 0 var(--color-accent); }
  @media (hover: hover) { .link:not([aria-current="page"]):hover { background: color-mix(in srgb, var(--color-accent) 9%, transparent); color: var(--color-text); } }

  .sidebar[data-collapsed] { padding-inline: var(--space-2); justify-items: center; }
  .sidebar[data-collapsed] .hide-c { display: none; }
  .sidebar[data-collapsed] .nav { margin: 0; padding: 0; }
  .sidebar[data-collapsed] .link { justify-content: center; inline-size: 2.6rem; padding: 0; }
  .sidebar[data-collapsed] .divisor { inline-size: 2rem; margin-inline: auto; }
}
</style>
