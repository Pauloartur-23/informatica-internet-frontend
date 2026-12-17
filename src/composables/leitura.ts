/** Leitura: materiais que a pessoa marcou como lidos (guardado no servidor e neste aparelho) e o modo foco. */
import { reactive, ref } from 'vue'
import { leiturasApi } from '@/api/sala'

const CHAVE = 'sala:lidos'
function ler(): number[] {
  try { return JSON.parse(localStorage.getItem(CHAVE) ?? '[]') } catch { return [] }
}
const lidos = reactive(new Set<number>(ler()))
function gravar() {
  try { localStorage.setItem(CHAVE, JSON.stringify([...lidos].slice(-500))) } catch { /* sem storage */ }
}
export const foiLido = (id: number) => lidos.has(id)

/** Marca na hora (a tela não espera) e avisa o servidor, que conta o passo nas trilhas. */
export function marcarLido(id: number, sim = true) {
  if (sim) lidos.add(id)
  else lidos.delete(id)
  gravar()
  ;(sim ? leiturasApi.marcar(id) : leiturasApi.desmarcar(id)).catch(() => { /* fica no aparelho; tenta de novo na próxima */ })
}

/** Traz do servidor o que foi lido em outro aparelho. */
export async function sincronizarLeituras(turma?: number) {
  try {
    for (const l of await leiturasApi.listar(turma)) lidos.add(l.atividade)
    gravar()
  } catch { /* sem rede: usa o que tem no aparelho */ }
}

/** Modo foco: esconde o menu e o topo para ler ou fazer a atividade sem distração. */
export const modoFoco = ref(false)
