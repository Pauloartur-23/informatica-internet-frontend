<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { site } from '@/config/site'
import SitePreloader from '@/components/layout/SitePreloader.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteToast from '@/components/layout/SiteToast.vue'
import AppShell from '@/components/app/AppShell.vue'
import ConfirmHost from '@/components/kit/ConfirmHost.vue'
import { useOnline } from '@/composables/useOnline'
import { useToast } from '@/composables/useToast'
import {
  curtainCover, curtainReveal, gsap, initReveals, lockScroll, ScrollTrigger,
  scrollToTarget, scrollToTop, startSmoothScroll,
} from '@/motion/useMotion'

const route = useRoute()
const ready = ref(false)
const main = ref<HTMLElement>()
const progress = ref<HTMLElement>()
const transition = site.motion.pageTransition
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
  // Preloader só existe no site. Entrando direto no painel, a página já está pronta.
  if (startedOnSite) lockScroll(true)
  else {
    // Painel e telas de sistema não têm preloader: libera na hora o que estava escondido esperando reveal
    ready.value = true
    document.documentElement.classList.add('is-ready')
  }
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

/* Cortina: cobre, troca a página por baixo, volta ao topo e descobre */
async function onLeave(_el: Element, done: () => void) {
  lockScroll(true)
  await curtainCover(route.meta.title ?? '')
  done()
}
async function onEnter(el: Element, done: () => void) {
  scrollToTop()
  ScrollTrigger.refresh()
  lockScroll(false)
  onPageReady(el)
  await curtainReveal()
  done()
}

/* Fade/none: sobe para o topo depois que a página antiga saiu */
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
    <SitePreloader v-if="startedOnSite" @done="onLoaded" />
    <div v-if="site.motion.progressBar" ref="progress" class="progress-bar" aria-hidden="true" />
    <div v-if="site.motion.grain" class="grain" aria-hidden="true" />
    <SiteHeader />

    <main id="conteudo" ref="main">
      <RouterView v-slot="{ Component, route: r }">
        <Transition v-if="transition === 'curtain'" mode="out-in" :css="false" @leave="onLeave" @enter="onEnter">
          <component :is="Component" :key="r.meta.authSide ? '/conta' : r.path" :ready="ready" />
        </Transition>
        <Transition
          v-else
          mode="out-in"
          :name="transition === 'fade' ? 'page-fade' : 'page-none'"
          @after-leave="onAfterLeave"
          @after-enter="onAfterEnter"
        >
          <component :is="Component" :key="r.meta.authSide ? '/conta' : r.path" :ready="ready" />
        </Transition>
      </RouterView>
    </main>

    <SiteFooter v-if="!route.meta.authSide" />
  </template>
  <SiteToast />
  <ConfirmHost />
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
