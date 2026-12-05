/**
 * Tela de carregamento entre páginas.
 * Aparece ao abrir o site e ao trocar de página. Dentro do painel (turma → turma) só aparece se a
 * página demorar, para não piscar a cada clique. Fica no mínimo um instante na tela, para não ser um flash.
 */
import { ref } from 'vue'
import type { Router } from 'vue-router'

export const carregando = ref(true)
export const textoCarregando = ref('')

const MINIMO = 450
const ATRASO_NO_PAINEL = 220
let desde = 0
let atraso = 0
let fim = 0

function mostrar(texto: string) {
  clearTimeout(fim)
  textoCarregando.value = texto
  if (!carregando.value) desde = performance.now()
  carregando.value = true
}

export function esconderCarregando() {
  clearTimeout(atraso)
  atraso = 0
  const falta = Math.max(0, MINIMO - (performance.now() - desde))
  clearTimeout(fim)
  fim = window.setTimeout(() => (carregando.value = false), falta)
}

export function ligarCarregamento(router: Router) {
  desde = performance.now()
  router.beforeEach((to, from) => {
    if (!from.matched.length) return // primeira carga: o App controla
    if (to.path === from.path) return // só mudou a âncora ou a busca
    const conta = (r: typeof to) => r.matched[0]?.path === '/conta'
    if (conta(to) && conta(from)) return // entre Entrar e Criar conta o próprio painel anima
    const titulo = String(to.meta.title ?? '')
    const noPainel = to.meta.layout === 'app' && from.meta.layout === 'app'
    if (noPainel) {
      clearTimeout(atraso)
      atraso = window.setTimeout(() => mostrar(titulo), ATRASO_NO_PAINEL)
    } else mostrar(titulo)
  })
  router.afterEach(() => esconderCarregando())
  router.onError(() => esconderCarregando())
}
