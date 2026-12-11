/**
 * Motor de motion do template. Junta o que se repete nos sites:
 * - curva única "soft" (nk.studio) + curva de cortina (landonorris.com), como no portfólio
 * - reveals declarativos por atributo: data-reveal="lines|block|slow", data-fade,
 *   data-stagger (filhos um a um), data-surge (imagem abre por uma elipse) e data-abre (faixa que se abre no scroll)
 * - fallback em CSS puro (IntersectionObserver + keyframe), como o v-reveal do Urban Burger
 * - Lenis + ScrollTrigger sincronizados
 * - cortina elíptica entre páginas
 * Tudo respeita prefers-reduced-motion.
 */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { CustomEase } from 'gsap/CustomEase'
import Lenis from 'lenis'
import { site } from '@/config/site'

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase)
CustomEase.create('soft', '.18,1,.32,1')
CustomEase.create('curtain', '.65,.05,0,1')

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const canHover = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches

/* ---------------------------------------------------------------- scroll */

let lenis: Lenis | null = null

export function startSmoothScroll() {
  if (lenis || !site.motion.smoothScroll || site.motion.engine !== 'gsap' || prefersReducedMotion()) return lenis
  lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis?.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}

/** Velocidade do scroll (px/frame) para marquee, selos que giram etc. Devolve a função que desliga. */
export function onScrollVelocity(cb: (velocity: number) => void) {
  if (!lenis) return () => {}
  return lenis.on('scroll', (l: Lenis) => cb(l.velocity))
}

export function scrollToTarget(target: string | HTMLElement, immediate = false) {
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (!el) return
  const offset = -parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) * 16 || 0
  if (lenis) {
    lenis.scrollTo(el, {
      offset,
      immediate,
      duration: 1.2,
      easing: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    })
  } else {
    el.scrollIntoView({ behavior: immediate || prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  else window.scrollTo(0, 0)
}

export function lockScroll(locked: boolean) {
  if (lenis) locked ? lenis.stop() : lenis.start()
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}

/* --------------------------------------------------------------- reveals */

const MASK = { overflow: 'visible', clipPath: 'inset(0 -100vw)', paddingBottom: '0.12em', marginBottom: '-0.12em', verticalAlign: 'top' }

/** R1 (nk.studio): cada linha sobe de dentro de uma máscara com leve rotação. */
function linesReveal(el: HTMLElement, slow = false) {
  const delay = Number(el.dataset.delay ?? 0)
  return SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    autoSplit: true,
    onSplit(self) {
      gsap.set(self.masks, MASK)
      return gsap.from(self.lines, {
        yPercent: 110,
        rotation: 6,
        transformOrigin: '0% 100%',
        duration: slow ? 1.1 : 0.85,
        ease: 'soft',
        stagger: 0.08,
        delay,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      })
    },
  })
}

/** R5 (landonorris.com): linha abre da esquerda e um bloco de acento sai por cima. */
function blockReveal(el: HTMLElement) {
  return SplitText.create(el, {
    type: 'lines',
    autoSplit: true,
    onSplit(self) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
      self.lines.forEach((line, i) => {
        const node = line as HTMLElement
        node.style.position = 'relative'
        const block = Object.assign(document.createElement('span'), { className: 'line-block' })
        node.appendChild(block)
        tl.fromTo(node, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.6, ease: 'power2.out' }, i * 0.08)
          .fromTo(block, { scaleX: 1 }, { scaleX: 0, duration: 0.6, ease: 'power2.inOut' }, i * 0.08 + 0.3)
      })
      return tl
    },
  })
}

function fadeReveal(el: HTMLElement) {
  return gsap.from(el, {
    autoAlpha: 0,
    y: 24,
    duration: 0.8,
    ease: 'soft',
    delay: Number(el.dataset.delay ?? 0),
    scrollTrigger: { trigger: el, start: 'top 90%', once: true },
  })
}

/** Filhos entram um a um, subindo (cards, listas de perguntas). */
function staggerReveal(el: HTMLElement) {
  return gsap.from(el.children, {
    autoAlpha: 0,
    y: 32,
    scale: 0.97,
    duration: 0.8,
    ease: 'soft',
    stagger: 0.08,
    clearProps: 'transform',
    scrollTrigger: { trigger: el, start: 'top 85%', once: true },
  })
}

/** R5b (landonorris.com): a imagem abre por uma elipse de baixo para cima e assenta no lugar. */
function surgeReveal(el: HTMLElement) {
  return gsap.fromTo(
    el,
    { clipPath: 'ellipse(120% 0% at 50% 100%)', y: 48 },
    {
      clipPath: 'ellipse(120% 140% at 50% 100%)', y: 0, duration: 1.2, ease: 'curtain', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
    },
  )
}

/** R12: faixa que chega como um cartão arredondado e se abre até a largura toda conforme a página rola. */
export function abreNoScroll(el: HTMLElement) {
  return gsap.fromTo(
    el,
    { clipPath: 'inset(4% 2% round 2rem)' },
    { clipPath: 'inset(0% 0% round 0rem)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 30%', scrub: 0.6 } },
  )
}

/** Engine 'css': adiciona .reveal-css e solta a animação quando entra na tela (uma vez). */
function cssReveals(scope: ParentNode) {
  const els = scope.querySelectorAll<HTMLElement>('[data-reveal], [data-fade]')
  if (!('IntersectionObserver' in window)) return () => {}
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.classList.add('is-visible')
        io.unobserve(e.target)
      }),
    { rootMargin: '0px 0px -10% 0px' },
  )
  els.forEach((el) => {
    el.classList.add('reveal-css')
    const d = Number(el.dataset.delay ?? 0)
    if (d) el.style.animationDelay = `${d}s`
    // Terminada a entrada, devolve o elemento ao normal para os hovers funcionarem
    el.addEventListener('animationend', function done(ev) {
      if (ev.target !== el) return
      el.classList.remove('reveal-css', 'is-visible')
      el.style.animationDelay = ''
      el.removeEventListener('animationend', done)
    })
    io.observe(el)
  })
  return () => io.disconnect()
}

let revertCurrent: () => void = () => {}

/**
 * Liga os reveals de tudo que estiver dentro de `scope`.
 * Chame uma vez por página (o App já chama depois do preloader e a cada troca de rota).
 */
export function initReveals(scope: ParentNode = document) {
  revertCurrent()
  document.documentElement.classList.add('is-ready')
  if (prefersReducedMotion()) return

  if (site.motion.engine === 'css') {
    revertCurrent = cssReveals(scope)
    return
  }

  const ctx = gsap.context(() => {
    scope.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      const kind = el.dataset.reveal || site.motion.titleReveal
      if (kind === 'block') blockReveal(el)
      else if (kind === 'fade') fadeReveal(el)
      else linesReveal(el, kind === 'slow')
    })
    scope.querySelectorAll<HTMLElement>('[data-fade]').forEach(fadeReveal)
    scope.querySelectorAll<HTMLElement>('[data-stagger]').forEach(staggerReveal)
    scope.querySelectorAll<HTMLElement>('[data-surge]').forEach(surgeReveal)
    scope.querySelectorAll<HTMLElement>('[data-abre]').forEach(abreNoScroll)
  })
  revertCurrent = () => ctx.revert()
  ScrollTrigger.refresh()
}

/* ------------------------------------------------------- cortina de página */

let curtain: HTMLElement | null = null

function buildCurtain() {
  const node = Object.assign(document.createElement('div'), { className: 'curtain' })
  node.setAttribute('aria-hidden', 'true')
  node.innerHTML = '<div class="curtain-a"></div><div class="curtain-b"><p class="curtain-name"></p></div>'
  document.body.appendChild(node)
  return node
}

const CLOSED_BOTTOM = 'ellipse(150% 0% at 50% 100%)'
const OPEN = 'ellipse(150% 160% at 50% 100%)'
const CLOSED_TOP = 'ellipse(150% 0% at 50% 0%)'

/** Cobre a tela de baixo para cima (duas camadas) e escreve o nome da próxima página. */
export function curtainCover(label: string) {
  return new Promise<void>((resolve) => {
    if (prefersReducedMotion()) return resolve()
    curtain ??= buildCurtain()
    const c = curtain
    const nameEl = c.querySelector<HTMLElement>('.curtain-name')!
    nameEl.innerHTML = [...label].map((ch) => `<span>${ch === ' ' ? '&nbsp;' : ch}</span>`).join('')
    const panels = c.querySelectorAll('.curtain-a, .curtain-b')
    gsap
      .timeline({ onComplete: resolve })
      .set(c, { autoAlpha: 1 })
      .set(panels, { clipPath: CLOSED_BOTTOM })
      .set(nameEl.children, { yPercent: 110 })
      .to(panels, { clipPath: OPEN, duration: 0.7, ease: 'curtain', stagger: 0.12 })
      .to(nameEl.children, { yPercent: 0, duration: 0.6, ease: 'soft', stagger: 0.03 }, 0.45)
  })
}

/** Descobre a tela saindo por cima. */
export function curtainReveal() {
  return new Promise<void>((resolve) => {
    if (!curtain || prefersReducedMotion()) return resolve()
    const c = curtain
    const nameEl = c.querySelector<HTMLElement>('.curtain-name')!
    const panels = [...c.querySelectorAll('.curtain-a, .curtain-b')].reverse()
    gsap
      .timeline({ onComplete: resolve })
      .to(nameEl.children, { yPercent: -110, duration: 0.4, ease: 'power2.in', stagger: 0.015 })
      .to(panels, { clipPath: CLOSED_TOP, duration: 0.8, ease: 'curtain', stagger: 0.1 }, 0.2)
      .set(c, { autoAlpha: 0 })
  })
}

export { gsap, ScrollTrigger, SplitText }
