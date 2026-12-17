<script setup lang="ts">
/** Moldura da área logada: topbar na largura toda; embaixo, sidebar (recolhível no desktop, drawer no celular) e o conteúdo. */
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
import { modoFoco } from '@/composables/leitura'
</script>

<template>
  <div class="shell" :data-collapsed="collapsed || undefined" :data-foco="modoFoco || undefined">
    <AppTopbar v-if="!modoFoco" :collapsed="collapsed" @menu="mobileOpen = true" @collapse="collapsed = !collapsed" />
    <UiDrawer v-model="mobileOpen" title="Menu" side="left" class="mobile-nav">
      <AppSidebar @navigate="mobileOpen = false" />
    </UiDrawer>

    <div class="corpo">
      <aside v-if="!modoFoco" class="side" aria-label="Menu lateral">
        <AppSidebar :collapsed="collapsed" />
      </aside>
      <main id="conteudo" class="content" tabindex="-1">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .shell { display: grid; grid-template-rows: auto 1fr; min-block-size: 100dvh; }
  .corpo { display: grid; min-inline-size: 0; }
  .side { display: none; }
  .content { display: grid; align-content: start; gap: var(--space-6); padding: var(--space-8) var(--gutter) var(--space-16); min-inline-size: 0; }
  .content:focus { outline: none; }
  .shell[data-foco] { grid-template-rows: 1fr; }
  .shell[data-foco] .corpo { grid-template-columns: minmax(0, 1fr); }
  .shell[data-foco] .content { max-inline-size: 64rem; inline-size: 100%; margin-inline: auto; }
  .mobile-nav :deep(.body) { padding: 0; }
  .mobile-nav :deep(.head) { display: none; }
  @media (width >= 64rem) {
    .corpo { grid-template-columns: var(--sidebar-w) minmax(0, 1fr); transition: grid-template-columns var(--dur-base) var(--ease-soft); }
    .shell[data-collapsed] .corpo { grid-template-columns: var(--sidebar-w-collapsed) minmax(0, 1fr); }
    .side { position: sticky; inset-block-start: var(--topbar-h); display: block; block-size: calc(100dvh - var(--topbar-h)); border-inline-end: var(--line); background: var(--color-bg); }
    .content { padding-inline: clamp(var(--space-6), 3vw, var(--space-12)); }
  }
}
</style>
