/**
 * Escolha de cookies do visitante, guardada no próprio navegador (chave "sala-cookies").
 * "todos": aceita também os opcionais (medição de uso, se um dia existirem).
 * "necessarios": só o que o site precisa para funcionar (login e preferências).
 * Mudou o texto dos termos de um jeito que pede novo aceite? Suba VERSAO e o aviso volta.
 */
import { computed, ref } from 'vue'

export type EscolhaCookies = 'todos' | 'necessarios'
const CHAVE = 'sala-cookies'
const VERSAO = 1

function ler(): EscolhaCookies | null {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as { escolha?: EscolhaCookies; versao?: number } | null
    return salvo?.versao === VERSAO && salvo.escolha ? salvo.escolha : null
  } catch {
    return null
  }
}

const escolha = ref<EscolhaCookies | null>(ler())
const aberto = ref(escolha.value === null)

function escolher(e: EscolhaCookies) {
  escolha.value = e
  aberto.value = false
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ escolha: e, versao: VERSAO, em: new Date().toISOString() }))
  } catch {
    /* navegador sem armazenamento: vale só nesta visita */
  }
}

export function useCookies() {
  return {
    escolha,
    aberto,
    opcionaisPermitidos: computed(() => escolha.value === 'todos'),
    aceitarTodos: () => escolher('todos'),
    soNecessarios: () => escolher('necessarios'),
    reabrir: () => { aberto.value = true },
  }
}
