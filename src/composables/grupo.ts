/** Contador de mensagens não lidas do grupo de cada turma (compartilhado entre a barra lateral e as abas). */
import { ref } from 'vue'
import { conversasApi } from '@/api/sala'

export const naoLidasGrupo = ref<Record<number, number>>({})

let ultimaBusca = 0
export async function atualizarNaoLidas(forcar = false) {
  if (!forcar && Date.now() - ultimaBusca < 20_000) return
  ultimaBusca = Date.now()
  try {
    const r = await conversasApi.naoLidas()
    naoLidasGrupo.value = Object.fromEntries(Object.entries(r).map(([k, v]) => [Number(k), v]))
  } catch { /* sem rede: fica o último valor */ }
}
