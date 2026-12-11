<script setup lang="ts">
/**
 * Nome do site feito de pontinhos, num "quadro" (canvas).
 * Quando o quadro aparece na tela, os pontos espalhados voam até formar a palavra, que fica em cinza.
 * Com o mouse em cima: a palavra ganha um degradê de azul e, perto do cursor, os pontos fogem e acendem,
 * com um brilho em volta. No celular (sem hover), o toque faz o mesmo efeito.
 * Com "reduzir movimento", a palavra aparece pronta, sem animação.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(defineProps<{ text: string; gap?: number }>(), { gap: 6 })
const emit = defineEmits<{ formado: [boolean] }>()

const caixa = ref<HTMLDivElement>()
const tela = ref<HTMLCanvasElement>()

interface Ponto { hx: number; hy: number; sx: number; sy: number; x: number; y: number; vx: number; vy: number; luz: number; vel: number; fase: number; t: number }
let pontos: Ponto[] = []
let ctx: CanvasRenderingContext2D | null = null
let largura = 0
let altura = 0
let palavraX0 = 0
let palavraX1 = 1
let raf = 0
let montado = false
let visivel = false
let aceso = false
let mouse = { x: -9999, y: -9999, dentro: false }
let cores = { base: '#777', a: '#6aa8ff', b: '#3b6fe0' }
const reduzido = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const semHover = typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches
let obsTamanho: ResizeObserver | undefined
let obsVisivel: IntersectionObserver | undefined
let obsTema: MutationObserver | undefined

function lerCores() {
  const css = getComputedStyle(caixa.value!)
  const v = (n: string, f: string) => css.getPropertyValue(n).trim() || f
  cores = { base: v('--dot-base', cores.base), a: v('--dot-a', cores.a), b: v('--dot-b', cores.b) }
}

function montarPontos() {
  if (!caixa.value || !tela.value) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  largura = caixa.value.clientWidth
  const texto = props.text.toUpperCase()
  const familia = getComputedStyle(caixa.value).fontFamily || 'sans-serif'

  // Palavra achatada e larga: a altura é fixa (uma fatia da tela) e o texto é esticado na horizontal
  // até ocupar ~92% da largura.
  altura = Math.round(Math.min(Math.max(innerHeight * 0.26, 130), 250))
  const tamanho = altura * 0.9

  tela.value.width = largura * dpr
  tela.value.height = altura * dpr
  tela.value.style.height = `${altura}px`
  ctx = tela.value.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)

  const off = document.createElement('canvas')
  off.width = largura
  off.height = altura
  const o = off.getContext('2d', { willReadFrequently: true })!
  o.font = `800 ${tamanho}px ${familia}`
  o.textBaseline = 'alphabetic'
  const mt = o.measureText(texto)
  const esticar = Math.max(1, (largura * 0.92) / mt.width)
  const larguraFinal = mt.width * esticar
  palavraX0 = (largura - larguraFinal) / 2
  palavraX1 = palavraX0 + larguraFinal
  const alturaLetra = mt.actualBoundingBoxAscent + mt.actualBoundingBoxDescent
  const y0 = (altura + alturaLetra) / 2 - mt.actualBoundingBoxDescent
  o.setTransform(esticar, 0, 0, 1, palavraX0, 0)
  o.fillText(texto, 0, y0)
  o.setTransform(1, 0, 0, 1, 0, 0)
  const dados = o.getImageData(0, 0, largura, altura).data
  const passo = props.gap
  const novos: Ponto[] = []
  for (let y = Math.floor(passo / 2); y < altura; y += passo) {
    for (let x = Math.floor(passo / 2); x < largura; x += passo) {
      if (dados[(y * largura + x) * 4 + 3]! > 140) {
        // Espalhado pelo quadro inteiro
        const sx = 8 + Math.random() * (largura - 16)
        const sy = 8 + Math.random() * (altura - 16)
        const comeco = reduzido ? { x, y } : { x: sx, y: sy }
        novos.push({ hx: x, hy: y, sx, sy, x: comeco.x, y: comeco.y, vx: 0, vy: 0, luz: 0, vel: 0.03 + Math.random() * 0.07, fase: Math.random() * Math.PI * 2, t: (x - palavraX0) / Math.max(1, larguraFinal) })
      }
    }
  }
  pontos = novos
  lerCores()
  desenhar(performance.now())
}

function passo(agora: number) {
  let mexendo = false
  const raio = 110
  for (const p of pontos) {
    let alvoX = p.hx
    let alvoY = p.hy
    if (!montado && !reduzido) {
      // Flutuando: cada ponto dá voltinhas lentas em torno do lugar espalhado
      alvoX = p.sx + Math.cos(agora / 1400 + p.fase) * 6
      alvoY = p.sy + Math.sin(agora / 1700 + p.fase) * 5
    }
    const k = montado ? p.vel : 0.012
    let ax = (alvoX - p.x) * k
    let ay = (alvoY - p.y) * k
    if (mouse.dentro) {
      const dx = p.x - mouse.x
      const dy = p.y - mouse.y
      const d2 = dx * dx + dy * dy
      if (d2 < raio * raio) {
        const d = Math.sqrt(d2) || 1
        const forca = (1 - d / raio) * (montado ? 2.4 : 0.8)
        ax += (dx / d) * forca
        ay += (dy / d) * forca
        p.luz = Math.max(p.luz, 1 - d / raio)
      }
    }
    p.vx = (p.vx + ax) * 0.8
    p.vy = (p.vy + ay) * 0.8
    p.x += p.vx
    p.y += p.vy
    p.luz *= 0.95
    if (Math.abs(p.vx) + Math.abs(p.vy) > 0.03 || p.luz > 0.02) mexendo = true
  }
  return mexendo || !montado
}

function hexRgb(h: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim())
  const n = m ? parseInt(m[1]!, 16) : 0x6aa8ff
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const
}
function misturar(a: string, b: string, t: number) {
  const A = hexRgb(a)
  const B = hexRgb(b)
  const c = A.map((v, i) => Math.round(v + (B[i]! - v) * t))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}

function desenhar(agora: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, largura, altura)
  const formado = montado || reduzido

  // Brilho em volta do cursor
  if (mouse.dentro && !reduzido) {
    const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 140)
    g.addColorStop(0, 'rgba(106,168,255,0.16)')
    g.addColorStop(1, 'rgba(106,168,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(mouse.x - 140, mouse.y - 140, 280, 280)
  }

  const r = Math.max(1, props.gap * 0.28)
  if (!formado || !aceso) {
    ctx.fillStyle = cores.base
    for (const p of pontos) {
      ctx.globalAlpha = formado ? 0.6 + p.luz * 0.4 : 0.35 + 0.25 * Math.sin(agora / 900 + p.fase) ** 2 + p.luz * 0.4
      ctx.beginPath()
      ctx.arc(p.x, p.y, r * (1 + p.luz * 0.5), 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    // Degradê de azul da esquerda para a direita da palavra, desenhado em 6 faixas
    const faixas = 6
    for (let f = 0; f < faixas; f++) {
      ctx.fillStyle = misturar(cores.a, cores.b, f / (faixas - 1))
      ctx.globalAlpha = 0.95
      ctx.beginPath()
      for (const p of pontos) {
        const faixa = Math.min(faixas - 1, Math.max(0, Math.floor(p.t * faixas)))
        if (faixa !== f || p.luz > 0.2) continue
        ctx.moveTo(p.x + r, p.y)
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      }
      ctx.fill()
    }
    ctx.fillStyle = '#ffffff'
    for (const p of pontos) {
      if (p.luz <= 0.2) continue
      ctx.globalAlpha = Math.min(1, 0.5 + p.luz)
      ctx.beginPath()
      ctx.arc(p.x, p.y, r * (1 + p.luz * 0.6), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

function loop(agora: number) {
  raf = 0
  const mexendo = passo(agora)
  desenhar(agora)
  if (mexendo && visivel) raf = requestAnimationFrame(loop)
}
function acordar() {
  if (reduzido || raf || !visivel) return
  raf = requestAnimationFrame(loop)
}
function formar(sim: boolean) {
  if (montado === sim) return
  montado = sim
  acordar()
}
function acender(sim: boolean) {
  if (aceso === sim) return
  aceso = sim
  emit('formado', sim)
  desenhar(performance.now())
  acordar()
}

function onMove(e: PointerEvent) {
  const r = tela.value!.getBoundingClientRect()
  mouse = { x: e.clientX - r.left, y: e.clientY - r.top, dentro: true }
  formar(true)
  acender(true)
  acordar()
}
function onLeave() {
  mouse.dentro = false
  if (!semHover) acender(false)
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
    if (visivel) formar(true)
    if (visivel) acordar()
  }, { threshold: 0.35 })
  obsVisivel.observe(caixa.value!)
  obsTema = new MutationObserver(() => { lerCores(); desenhar(performance.now()) })
  obsTema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  if (reduzido) emit('formado', true)
})
watch(() => props.text, () => montarPontos())
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  obsTamanho?.disconnect()
  obsVisivel?.disconnect()
  obsTema?.disconnect()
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
    --dot-base: #8a93a3;
    --dot-a: #8cc0ff;
    --dot-b: #2f5bff;
    font-family: var(--font-display);
    inline-size: 100%;
    touch-action: pan-y;
  }
  .dot-tela { display: block; inline-size: 100%; cursor: crosshair; }
}
</style>
