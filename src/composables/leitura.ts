/** Leitura: materiais que a pessoa já marcou como lidos (neste aparelho) e o modo foco. */
import { reactive, ref } from 'vue'

const CHAVE = 'sala:lidos'
function ler(): number[] {
  try { return JSON.parse(localStorage.getItem(CHAVE) ?? '[]') } catch { return [] }
}
const lidos = reactive(new Set<number>(ler()))
function gravar() {
  try { localStorage.setItem(CHAVE, JSON.stringify([...lidos].slice(-500))) } catch { /* sem storage */ }
}
export const foiLido = (id: number) => lidos.has(id)
export function marcarLido(id: number, sim = true) {
  if (sim) lidos.add(id)
  else lidos.delete(id)
  gravar()
}

/** Modo foco: esconde o menu e o topo para ler ou fazer a atividade sem distração. */
export const modoFoco = ref(false)
