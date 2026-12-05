<script setup lang="ts">
/**
 * Nome do site feito de pontinhos (canvas).
 * Parado, os pontos ficam embaralhados pela área. Com o mouse em cima, eles se desembaralham e
 * formam a palavra; perto do cursor, os pontos fogem um pouco e acendem em azul.
 * No celular (sem hover), a palavra se forma quando aparece na tela.
 * Com "reduzir movimento", a palavra aparece pronta, sem animação.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(defineProps<{ text: string; gap?: number }>(), { gap: 7 })

const caixa = ref<HTMLDivElement>()
const tela = ref<HTMLCanvasElement>()

interface Ponto { hx: number; hy: number; sx: number; sy: number; x: number; y: number; vx: number; vy: number; luz: number }
let pontos: Ponto[] = []
let ctx: CanvasRenderingContext2D | null = null
let largura = 0
let altura = 0
let dpr = 1
let raf = 0
let montado = false
let visivel = false
let mouse = { x: -9999, y: -9999, dentro: false }
let cores = { base: '#777', luz: '#6aa8ff' }
const reduzido = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const semHover = typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches
let obsTamanho: ResizeObserver | undefined
let obsVisivel: IntersectionObserver | undefined

function lerCores() {
  const css = getComputedStyle(caixa.value!)
  cores = { base: css.getPropertyValue('--dot-base').trim() || cores.base, luz: css.getPropertyValue('--dot-luz').trim() || cores.luz }
}

function montarPontos() {
  if (!caixa.value || !tela.value) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  largura = caixa.value.clientWidth
  const texto = props.text.toUpperCase()
  const familia = getComputedStyle(caixa.value).fontFamily || 'sans-serif'

  // Acha o tamanho da fonte para a palavra ocupar a largura toda
  const medidor = document.createElement('canvas').getContext('2d')!
  medidor.font = `800 100px ${familia}`
  const m = medidor.measureText(texto)
  const tamanho = Math.max(40, (largura / m.width) * 100 * 0.98)
  altura = Math.round(tamanho * 0.86)

  tela.value.width = largura * dpr
  tela.value.height = altura * dpr
  tela.value.style.height = `${altura}px`
  ctx = tela.value.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)

  // Desenha a palavra fora da tela e lê os pixels em grade
  const off = document.createElement('canvas')
  off.width = largura
  off.height = altura
  const o = off.getContext('2d', { willReadFrequently: true })!
  o.font = `800 ${tamanho}px ${familia}`
  o.textBaseline = 'alphabetic'
  o.fillStyle = '#000'
  const mt = o.measureText(texto)
  const x0 = (largura - mt.width) / 2
  const y0 = altura - (altura - (mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent)) / 2 - mt.actualBoundingBoxDescent
  o.fillText(texto, x0, y0)
  const dados = o.getImageData(0, 0, largura, altura).data
  const passo = props.gap
  const novos: Ponto[] = []
  for (let y = Math.floor(passo / 2); y < altura; y += passo) {
    for (let x = Math.floor(passo / 2); x < largura; x += passo) {
      if (dados[(y * largura + x) * 4 + 3]! > 140) {
        // Embaralhado perto de casa: dá para adivinhar a palavra, mas ela só se forma com o mouse
        const ang = Math.random() * Math.PI * 2
        const dist = Math.random() * passo * 2.6
        const sx = x + Math.cos(ang) * dist * 1.3
        const sy = y + Math.sin(ang) * dist
        const comeco = reduzido ? { x, y } : { x: sx, y: sy }
        novos.push({ hx: x, hy: y, sx, sy, x: comeco.x, y: comeco.y, vx: 0, vy: 0, luz: 0 })
      }
    }
  }
  pontos = novos
  lerCores()
  desenhar()
}

function passo() {
  let mexendo = false
  const raio = 90
  for (const p of pontos) {
    const alvoX = montado || reduzido ? p.hx : p.sx
    const alvoY = montado || reduzido ? p.hy : p.sy
    let ax = (alvoX - p.x) * (montado ? 0.075 : 0.02)
    let ay = (alvoY - p.y) * (montado ? 0.075 : 0.02)
    if (mouse.dentro && montado) {
      const dx = p.x - mouse.x
      const dy = p.y - mouse.y
      const d2 = dx * dx + dy * dy
      if (d2 < raio * raio) {
        const d = Math.sqrt(d2) || 1
        const forca = (1 - d / raio) * 2.2
        ax += (dx / d) * forca
        ay += (dy / d) * forca
        p.luz = 1
      }
    }
    p.vx = (p.vx + ax) * 0.82
    p.vy = (p.vy + ay) * 0.82
    p.x += p.vx
    p.y += p.vy
    p.luz *= 0.94
    if (Math.abs(p.vx) + Math.abs(p.vy) > 0.02 || p.luz > 0.02) mexendo = true
  }
  return mexendo
}

function desenhar() {
  if (!ctx) return
  ctx.clearRect(0, 0, largura, altura)
  const r = Math.max(1.1, props.gap * 0.3)
  ctx.fillStyle = cores.base
  ctx.globalAlpha = montado || reduzido ? 0.9 : 0.55
  ctx.beginPath()
  for (const p of pontos) {
    if (p.luz > 0.15) continue
    ctx.moveTo(p.x + r, p.y)
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
  }
  ctx.fill()
  ctx.fillStyle = cores.luz
  for (const p of pontos) {
    if (p.luz <= 0.15) continue
    ctx.globalAlpha = Math.min(1, 0.4 + p.luz)
    ctx.beginPath()
    ctx.arc(p.x, p.y, r * (1 + p.luz * 0.35), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function loop() {
  raf = 0
  const mexendo = passo()
  desenhar()
  if (mexendo && visivel) raf = requestAnimationFrame(loop)
}
function acordar() {
  if (reduzido || raf || !visivel) return
  raf = requestAnimationFrame(loop)
}

function onMove(e: PointerEvent) {
  const r = tela.value!.getBoundingClientRect()
  mouse = { x: e.clientX - r.left, y: e.clientY - r.top, dentro: true }
  montado = true
  acordar()
}
function onLeave() {
  mouse.dentro = false
  if (!semHover) montado = false
  acordar()
}

onMounted(async () => {
  await document.fonts?.ready
  montarPontos()
  obsTamanho = new ResizeObserver(() => {
    if (caixa.value && Math.abs(caixa.value.clientWidth - largura) > 4) montarPontos()
  })
  obsTamanho.observe(caixa.value!)
  obsVisivel = new IntersectionObserver(([e]) => {
    visivel = !!e?.isIntersecting
    if (visivel && semHover) montado = true
    if (visivel) acordar()
  }, { threshold: 0.3 })
  obsVisivel.observe(caixa.value!)
  // Troca de tema muda as cores
  const tema = new MutationObserver(() => { lerCores(); desenhar() })
  tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  onBeforeUnmount(() => tema.disconnect())
})
watch(() => props.text, () => montarPontos())
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  obsTamanho?.disconnect()
  obsVisivel?.disconnect()
})
</script>

<template>
  <div ref="caixa" class="dot-wordmark" role="img" :aria-label="text">
    <canvas ref="tela" class="dot-tela" @pointermove="onMove" @pointerleave="onLeave" @pointerdown="onMove" />
  </div>
</template>

<style scoped>
@layer components {
  .dot-wordmark {
    --dot-base: var(--color-text-muted);
    --dot-luz: var(--color-accent);
    font-family: var(--font-display);
    inline-size: 100%;
    touch-action: pan-y;
  }
  .dot-tela { display: block; inline-size: 100%; cursor: crosshair; }
}
</style>
