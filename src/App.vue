<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { site } from '@/config/site'
import PageLoader from '@/components/layout/PageLoader.vue'
import { esconderCarregando } from '@/composables/carregandoPagina'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteToast from '@/components/layout/SiteToast.vue'
import CookieBanner from '@/components/layout/CookieBanner.vue'
import AppShell from '@/components/app/AppShell.vue'
import ConfirmHost from '@/components/kit/ConfirmHost.vue'
import { useOnline } from '@/composables/useOnline'
import { useToast } from '@/composables/useToast'
import {
  gsap, initReveals, lockScroll, ScrollTrigger,
  scrollToTarget, scrollToTop, startSmoothScroll,
} from '@/motion/useMotion'

const route = useRoute()
const ready = ref(false)
const main = ref<HTMLElement>()
const progress = ref<HTMLElement>()
/** site: header, rodapé e motion do site · app: painel com sidebar · bare: tela cheia sem moldura (manutenção, offline…) */
const layout = computed(() => route.meta.layout ?? 'site')

// Avisa quando a conexão cai ou volta, em qualquer página (a tela /offline mostra o estado completo)
const online = useOnline()
const toast = useToast()
watch(online, (on) => toast.show(on ? 'Conexão de volta.' : 'Sem internet. O que já abriu continua aqui.', on ? 'success' : 'error', on ? 3000 : 6000))
const startedOnSite = layout.value === 'site'

onMounted(() => {
  history.scrollRestoration = 'manual'
  window.scrollTo(0, 0)
  // Tela de carregamento até as fontes chegarem (no máximo 1,2 s), depois a página começa a animar
  if (startedOnSite) lockScroll(true)
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]).then(() => {
    esconderCarregando()
    if (startedOnSite) onLoaded()
    else {
      ready.value = true
      document.documentElement.classList.add('is-ready')
    }
  })
})

// Troca de moldura (site ↔ painel): topo da página e reveals da página nova do site
watch(layout, async (next) => {
  scrollToTop()
  if (next !== 'site') return
  startSmoothScroll()
  await nextTick()
  ScrollTrigger.refresh()
  onPageReady(main.value ?? document)
})

/** Liga os reveals da página que acabou de entrar e vai até a âncora, se houver. */
function onPageReady(scope: ParentNode) {
  initReveals(scope)
  if (route.hash) requestAnimationFrame(() => scrollToTarget(route.hash, true))
}

async function onLoaded() {
  ready.value = true
  startSmoothScroll()
  lockScroll(false)
  await nextTick()
  onPageReady(main.value ?? document)
  if (site.motion.progressBar && progress.value) {
    gsap.to(progress.value, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } })
  }
}

/* A tela de carregamento cobre a troca; por baixo, a página antiga sai e a nova entra do topo */
function onAfterLeave() {
  scrollToTop()
}
function onAfterEnter(el: Element) {
  ScrollTrigger.refresh()
  onPageReady(el)
}

// Âncora na mesma página (ex.: /#contato estando em /)
watch(() => route.hash, (hash, old) => {
  if (hash && hash !== old && ready.value) scrollToTarget(hash)
})
</script>

<template>
  <a class="skip-link" href="#conteudo">Pular para o conteúdo</a>

  <AppShell v-if="layout === 'app'">
    <RouterView v-slot="{ Component, route: r }">
      <Transition name="app-page" mode="out-in" @after-leave="scrollToTop">
        <component :is="Component" :key="r.path" />
      </Transition>
    </RouterView>
  </AppShell>

  <main v-else-if="layout === 'bare'" id="conteudo">
    <RouterView v-slot="{ Component, route: r }">
      <Transition name="page-fade" mode="out-in">
        <component :is="Component" :key="r.path" />
      </Transition>
    </RouterView>
  </main>

  <template v-else>
    <div v-if="site.motion.progressBar" ref="progress" class="progress-bar" aria-hidden="true" />
    <div v-if="site.motion.grain" class="grain" aria-hidden="true" />
    <SiteHeader />

    <main id="conteudo" ref="main">
      <RouterView v-slot="{ Component, route: r }">
        <Transition
          mode="out-in"
          name="page-fade"
          @after-leave="onAfterLeave"
          @after-enter="onAfterEnter"
        >
          <component :is="Component" :key="r.meta.authSide ? '/conta' : r.path" :ready="ready" />
        </Transition>
      </RouterView>
    </main>

    <SiteFooter v-if="!route.meta.authSide" />
  </template>
  <PageLoader />
  <SiteToast />
  <ConfirmHost />
  <CookieBanner v-if="ready" />
</template>

<style>
/* Troca de página dentro do painel: rápida e discreta (cortina seria demais a cada clique) */
@layer components {
  .app-page-enter-active { transition: opacity 0.22s var(--ease-ui), translate 0.32s var(--ease-soft); }
  .app-page-leave-active { transition: opacity 0.12s var(--ease-ui); }
  .app-page-enter-from { opacity: 0; translate: 0 6px; }
  .app-page-leave-to { opacity: 0; }
}
</style>
