<script setup lang="ts">
/** Moldura da área logada: sidebar com as turmas (recolhível) no desktop, drawer no celular e topbar. */
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from './AppSidebar.vue'
import AppTopbar from './AppTopbar.vue'
import UiDrawer from '@/components/kit/UiDrawer.vue'
import { useHotkeys } from '@/composables/useHotkeys'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const ui = useUiStore()
const mobileOpen = ref(false)
const collapsed = computed({ get: () => ui.sidebarCollapsed, set: (v) => (ui.sidebarCollapsed = v) })

watch(() => route.path, () => (mobileOpen.value = false))

useHotkeys([
  { keys: '[', label: 'Recolher ou expandir a sidebar', group: 'Geral', run: () => (collapsed.value = !collapsed.value) },
  { keys: 't', label: 'Alternar tema', group: 'Geral', run: () => ui.toggleTheme() },
])
</script>

<template>
  <div class="shell" :data-collapsed="collapsed || undefined">
    <aside class="side" aria-label="Menu lateral">
      <AppSidebar :collapsed="collapsed" />
    </aside>
    <UiDrawer v-model="mobileOpen" title="Menu" side="left" class="mobile-nav">
      <AppSidebar @navigate="mobileOpen = false" />
    </UiDrawer>

    <div class="main-col">
      <AppTopbar :collapsed="collapsed" @menu="mobileOpen = true" @collapse="collapsed = !collapsed" />
      <main id="conteudo" class="content" tabindex="-1">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .shell { display: grid; min-block-size: 100dvh; }
  .side { display: none; }
  .main-col { display: grid; grid-template-rows: auto 1fr; min-inline-size: 0; }
  .content { display: grid; align-content: start; gap: var(--space-6); padding: var(--space-6) var(--gutter) var(--space-16); min-inline-size: 0; }
  .content:focus { outline: none; }
  .mobile-nav :deep(.body) { padding: 0; }
  .mobile-nav :deep(.head) { display: none; }
  @media (width >= 64rem) {
    .shell { grid-template-columns: var(--sidebar-w) minmax(0, 1fr); transition: grid-template-columns var(--dur-base) var(--ease-soft); }
    .shell[data-collapsed] { grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr); }
    .side { position: sticky; inset-block-start: 0; display: block; block-size: 100dvh; border-inline-end: var(--line); background: var(--color-bg); }
  }
}
</style>
