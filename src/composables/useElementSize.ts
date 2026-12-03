import { onMounted, onUnmounted, ref, type Ref } from 'vue'

/** Largura e altura de um elemento, atualizadas com ResizeObserver (gráficos desenham no tamanho real). */
export function useElementSize(el: Ref<HTMLElement | undefined>) {
  const width = ref(0)
  const height = ref(0)
  let ro: ResizeObserver | null = null
  onMounted(() => {
    if (!el.value) return
    ro = new ResizeObserver(([entry]) => {
      width.value = Math.round(entry!.contentRect.width)
      height.value = Math.round(entry!.contentRect.height)
    })
    ro.observe(el.value)
  })
  onUnmounted(() => ro?.disconnect())
  return { width, height }
}

/** Escala "bonita" para o eixo: devolve máximo arredondado e as marcas. */
export function niceTicks(max: number, count = 4) {
  if (max <= 0) return { max: 1, ticks: [0, 1] }
  const raw = max / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  const top = Math.ceil(max / step) * step
  return { max: top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) }
}
