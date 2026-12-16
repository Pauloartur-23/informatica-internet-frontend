<script setup lang="ts">
/**
 * Header fixo: transparente no topo, ganha fundo e borda ao rolar (Urban Burger).
 * Link ativo com sublinhado de acento. No celular, menu tela cheia que abre numa
 * elipse colada no topo (R3, landonorris.com), com Esc, foco preso e scroll travado.
 */
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { site } from '@/config/site'
import BaseButton from '@/components/ui/BaseButton.vue'
import { gsap, lockScroll, prefersReducedMotion } from '@/motion/useMotion'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import AppIcon from '@/components/kit/AppIcon.vue'

const route = useRoute()
const auth = useAuthStore()
const ui = useUiStore()
const escuro = computed(() => ui.theme !== 'light')
const scrolled = ref(false)
const open = ref(false)
const shown = ref(false)
const panel = ref<HTMLElement>()
const toggle = ref<HTMLButtonElement>()
let tl: gsap.core.Timeline | null = null

function onScroll() {
  scrolled.value = window.scrollY > 24
  medirSecao()
}

/*
 * Linha embaixo do link da seção atual: cresce conforme a seção é lida e passa para o
 * próximo link quando a próxima seção chega. Só na página inicial (links com #âncora).
 */
const navRef = ref<HTMLElement>()
const linha = ref({ x: 0, w: 0, visivel: false })
function medirSecao() {
  if (route.path !== '/' || !navRef.value) return void (linha.value.visivel = false)
  const marco = window.innerHeight * 0.35
  let achou = -1
  let progresso = 0
  site.nav.forEach((item, i) => {
    const id = item.to.split('#')[1]
    const el = id ? document.getElementById(id) : null
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.top <= marco && r.bottom > marco) {
      achou = i
      progresso = Math.min(1, Math.max(0, (marco - r.top) / Math.max(1, r.height)))
    }
  })
  const links = navRef.value.querySelectorAll<HTMLElement>('.nav-link')
  const link = links[achou]
  if (achou < 0 || !link) return void (linha.value.visivel = false)
  linha.value = { x: link.offsetLeft, w: link.offsetWidth * Math.max(0.06, progresso), visivel: true }
}

function buildTimeline() {
  if (!panel.value || prefersReducedMotion()) return null
  const links = panel.value.querySelectorAll('.menu-link')
  return gsap
    .timeline({ paused: true })
    .fromTo(panel.value, { clipPath: 'ellipse(120% 0% at 50% 0%)' }, { clipPath: 'ellipse(150% 100% at 50% 20%)', duration: 0.8, ease: 'power3.out' }, 0)
    .fromTo(links, { yPercent: 110 }, { yPercent: 0, duration: 0.7, stagger: 0.07, ease: 'back.out(1.2)' }, 0.25)
}

async function setOpen(value: boolean) {
  open.value = value
  lockScroll(value)
  if (value) shown.value = true
  await nextTick()
  tl ??= buildTimeline()
  if (value) {
    tl?.timeScale(1).play()
    panel.value?.querySelector<HTMLElement>('a')?.focus()
    return
  }
  toggle.value?.focus()
  // Saída mais rápida que a entrada; o painel só some quando a elipse fecha
  if (tl) tl.eventCallback('onReverseComplete', () => { shown.value = false }).timeScale(1.6).reverse()
  else shown.value = false
}

function onKey(e: KeyboardEvent) {
  if (!open.value) return
  if (e.key === 'Escape') return setOpen(false)
  if (e.key !== 'Tab' || !panel.value) return
  // Foco preso dentro do menu (inclui o botão de fechar)
  const nodes = [toggle.value, ...panel.value.querySelectorAll<HTMLElement>('a, button')].filter(Boolean) as HTMLElement[]
  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
}

watch(() => route.fullPath, () => {
  if (open.value) setOpen(false)
  nextTick(medirSecao)
})
onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', medirSecao, { passive: true })
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', medirSecao)
  window.removeEventListener('keydown', onKey)
  tl?.kill()
})
</script>

<template>
  <header class="header" :data-scrolled="scrolled" :data-open="open" :data-auth="route.meta.authSide">
    <div class="bar container">
      <RouterLink to="/" class="brand" aria-label="Ir para o início">
        <span class="brand-mark" aria-hidden="true">§</span>{{ site.name }}
      </RouterLink>

      <nav ref="navRef" class="nav" aria-label="Principal">
        <RouterLink v-for="item in site.nav" :key="item.to" :to="item.to" class="nav-link" exact-active-class="">{{ item.label }}</RouterLink>
        <span class="nav-linha" aria-hidden="true" :data-visivel="linha.visivel || undefined" :style="{ transform: `translateX(${linha.x}px)`, inlineSize: `${linha.w}px` }" />
      </nav>

      <BaseButton class="cta" :to="site.cta.to" :label="site.cta.label" :variant="route.path === site.cta.to ? 'solid' : 'outline'" />

      <span class="tema-sep" aria-hidden="true" />
      <button type="button" class="tema" :aria-label="escuro ? 'Usar tema claro' : 'Usar tema escuro'" :title="escuro ? 'Tema claro' : 'Tema escuro'" @click="ui.toggleTheme()">
        <Transition name="tema-ico" mode="out-in">
          <AppIcon :key="escuro ? 'sol' : 'lua'" :name="escuro ? 'sun' : 'moon'" />
        </Transition>
      </button>

      <RouterLink v-if="auth.isLoggedIn" to="/perfil" class="account" :aria-label="`Meu perfil (${auth.user?.name})`">
        <span class="avatar" aria-hidden="true">{{ auth.initials }}</span>
      </RouterLink>

      <button
        ref="toggle"
        class="toggle"
        type="button"
        :aria-expanded="open"
        aria-controls="site-menu"
        :aria-label="open ? 'Fechar menu' : 'Abrir menu'"
        @click="setOpen(!open)"
      >
        <span /><span />
      </button>
    </div>

    <div id="site-menu" ref="panel" class="menu" :hidden="!shown" data-theme="light">
      <nav class="menu-nav container" aria-label="Menu">
        <span v-for="(item, i) in site.nav" :key="item.to" class="menu-row">
          <span class="label muted">0{{ i + 1 }}</span>
          <RouterLink :to="item.to" class="menu-link">{{ item.label }}</RouterLink>
        </span>
        <span class="menu-row">
          <span class="label muted">0{{ site.nav.length + 1 }}</span>
          <RouterLink :to="auth.isLoggedIn ? '/perfil' : '/entrar'" class="menu-link">{{ auth.isLoggedIn ? 'Meu perfil' : 'Entrar' }}</RouterLink>
        </span>
      </nav>
      <p class="menu-foot container label">{{ site.contact.email }}</p>
    </div>
  </header>
</template>

<style scoped>
@layer components {
  .header {
    position: fixed;
    inset: 0 0 auto;
    z-index: var(--z-header);
    border-block-end: 1px solid transparent;
    transition: background-color var(--dur-base) var(--ease-ui), border-color var(--dur-base) var(--ease-ui), backdrop-filter var(--dur-base);
  }
  .header[data-scrolled="true"]:not([data-open="true"]) {
    background: color-mix(in srgb, var(--color-bg) 85%, transparent);
    border-color: var(--color-line);
    backdrop-filter: blur(10px);
  }
  .bar {
    position: relative;
    z-index: calc(var(--z-menu) + 1);
    display: flex;
    align-items: center;
    gap: var(--space-8);
    block-size: var(--header-h);
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    margin-inline-end: auto;
    font: 800 var(--text-md) / 1 var(--font-display);
    letter-spacing: -0.02em;
    text-transform: uppercase;
  }
  .brand-mark { color: var(--color-accent); }
  .nav { position: relative; display: none; gap: var(--space-8); }
  .nav-link {
    position: relative;
    padding-block: var(--space-2);
    font: 700 var(--text-sm) / 1 var(--font-text);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .nav-link::after {
    content: "";
    position: absolute;
    inset: auto 0 0;
    block-size: 2px;
    background: var(--color-accent);
    scale: 0 1;
    transform-origin: right;
    transition: scale var(--dur-base) var(--ease-soft);
  }
  .nav-linha {
    position: absolute; inset-block-end: calc(var(--space-2) * -1 + 2px); inset-inline-start: 0; block-size: 2px; border-radius: 2px;
    background: var(--color-accent); opacity: 0; pointer-events: none;
    transition: transform 0.5s var(--ease-soft), inline-size 0.15s linear, opacity 0.3s ease;
  }
  .nav-linha[data-visivel] { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .nav-linha { transition: opacity 0.3s ease; } }
  @media (hover: hover) {
    .nav-link:hover::after { scale: 1 1; transform-origin: left; }
  }
  /* Na própria página: "Entrar" fica sublinhado (o botão "Criar conta" fica azul cheio pelo variant) */
  .account-link.router-link-active::after { scale: 1 1; }
  .cta { display: none; }
  /* Telas de acesso: o que fica por cima da faixa azul troca de cor para aparecer */
  .header[data-auth="left"]:not([data-scrolled="true"]) .cta { --color-accent: oklch(97% 0.01 255); --color-accent-text: oklch(97% 0.01 255); --color-on-accent: oklch(15% 0.04 264); }
  .header[data-auth="right"]:not([data-scrolled="true"]) .brand-mark { color: oklch(15% 0.04 264); }
  @media (width < 64rem) { .header[data-auth]:not([data-scrolled="true"]) .brand-mark { color: oklch(15% 0.04 264); } }
  .account-link { display: none; }

  /* Tema: barrinha separando do "Criar conta" e botão redondo com sol/lua */
  .tema-sep { display: none; margin-inline: calc(var(--space-8) * -0.5); inline-size: 1px; block-size: 1.75rem; background: var(--color-line); }
  .tema {
    display: grid; place-items: center; inline-size: 2.75rem; aspect-ratio: 1;
    border: var(--line); border-radius: var(--radius-full); color: var(--color-text); cursor: pointer;
    transition: border-color var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui), translate 0.35s cubic-bezier(0.34, 1.5, 0.5, 1), box-shadow 0.35s var(--ease-soft);
  }
  .tema :deep(svg) { inline-size: 1.15rem; transition: rotate 0.5s cubic-bezier(0.34, 1.5, 0.5, 1); }
  @media (width < 64rem) { .tema { margin-inline: auto calc(var(--space-8) * -0.6); } }
  /* Hover igual aos botões cheios: fica azul, sobe um pouco e ganha a sombra azul */
  @media (hover: hover) {
    .tema:hover, .header[data-auth]:not([data-scrolled="true"]) .tema:hover {
      border-color: var(--color-accent); color: var(--color-on-accent); translate: 0 -2px;
      background: linear-gradient(180deg, color-mix(in srgb, var(--color-accent) 82%, white), color-mix(in srgb, var(--color-accent) 86%, oklch(35% 0.2 264)));
      box-shadow: inset 0 1px 0 oklch(100% 0 0 / 0.4), 0 14px 26px -12px color-mix(in srgb, var(--color-accent) 95%, transparent);
    }
    .tema:hover :deep(svg) { rotate: -20deg; }
  }
  .tema:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .tema-ico-enter-active, .tema-ico-leave-active { transition: opacity 0.2s ease, rotate 0.35s var(--ease-soft), scale 0.35s var(--ease-soft); }
  .tema-ico-enter-from { opacity: 0; rotate: -90deg; scale: 0.6; }
  .tema-ico-leave-to { opacity: 0; rotate: 90deg; scale: 0.6; }
  /* Por cima do azul das telas de acesso */
  .header[data-auth]:not([data-scrolled="true"]) .tema { color: oklch(97% 0.01 255); border-color: oklch(97% 0.01 255 / 0.5); }
  .header[data-auth]:not([data-scrolled="true"]) .tema-sep { background: oklch(97% 0.01 255 / 0.45); }
  .avatar {
    display: grid;
    place-items: center;
    inline-size: 2.75rem;
    aspect-ratio: 1;
    border-radius: var(--radius-full);
    background: var(--color-accent);
    color: var(--color-on-accent);
    font: 800 var(--text-sm) / 1 var(--font-display);
    transition: scale var(--dur-fast) var(--ease-ui), box-shadow var(--dur-fast) var(--ease-ui);
  }
  .account.router-link-active .avatar { box-shadow: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-accent); }
  @media (hover: hover) { .account:hover .avatar { scale: 1.06; } }

  .toggle {
    display: grid;
    place-content: center;
    gap: 6px;
    inline-size: 2.75rem;
    aspect-ratio: 1;
    border: var(--line);
    border-radius: var(--radius-full);
  }
  .toggle span {
    display: block;
    inline-size: 1.1rem;
    block-size: 1.5px;
    background: currentColor;
    transition: translate var(--dur-base) var(--ease-soft), rotate var(--dur-base) var(--ease-soft);
  }
  .header[data-open="true"] .bar { color: var(--color-invert-text); }
  .header[data-open="true"] .toggle span:first-child { translate: 0 3.75px; rotate: 45deg; }
  .header[data-open="true"] .toggle span:last-child { translate: 0 -3.75px; rotate: -45deg; }

  .menu {
    position: fixed;
    inset: 0;
    z-index: var(--z-menu);
    display: grid;
    grid-template-rows: 1fr auto;
    padding-block: calc(var(--header-h) + var(--space-8)) var(--space-8);
    clip-path: ellipse(150% 100% at 50% 20%);
  }
  .menu[hidden] { display: none; }
  .menu-nav { display: grid; align-content: center; gap: var(--space-2); }
  .menu-row { display: flex; align-items: baseline; gap: var(--space-4); overflow: clip; }
  .menu-link {
    display: inline-block;
    font: 700 var(--text-3xl) / 1 var(--font-display);
    letter-spacing: var(--tracking-display);
  }
  .menu-link.router-link-exact-active { color: var(--color-accent-text); }

  @media (width >= 64rem) {
    .nav, .cta, .account-link { display: flex; }
    .tema-sep { display: block; }
    .toggle, .menu { display: none; }
  }
}
</style>
