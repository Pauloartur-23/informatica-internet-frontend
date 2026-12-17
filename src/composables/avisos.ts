/**
 * Notificações da área logada, montadas a partir das atividades:
 * prazos que vencem nos próximos 7 dias e atividades novas dos últimos 5 dias (de outras pessoas).
 * O que já foi lido fica guardado neste navegador.
 */
import { computed, ref } from 'vue'
import { atividadesApi, type Atividade } from '@/api/sala'
import { useAuthStore } from '@/stores/auth'

export type TipoAviso = 'prazo' | 'nova'
export interface Notificacao { chave: string; tipo: TipoAviso; atividade: Atividade; quando: string }

const CHAVE = 'sala:avisos-lidos'
const lerLidos = (): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as string[]) } catch { return new Set() }
}

const lista = ref<Notificacao[]>([])
const lidos = ref<Set<string>>(lerLidos())
const carregando = ref(false)
let ultima = 0

function guardar() {
  try { localStorage.setItem(CHAVE, JSON.stringify([...lidos.value].slice(-300))) } catch { /* sem storage */ }
}

export function useAvisos() {
  const auth = useAuthStore()

  async function carregar(force = false) {
    if (!auth.user || carregando.value || (!force && Date.now() - ultima < 60_000)) return
    carregando.value = true
    try {
      const agora = Date.now()
      const todas = await atividadesApi.listar({ status: 'publicada' })
      const out: Notificacao[] = []
      for (const a of todas) {
        if (a.prazo && a.tipo !== 'material') {
          const t = +new Date(a.prazo)
          if (t > agora && t < agora + 7 * 864e5) out.push({ chave: `p-${a.id}`, tipo: 'prazo', atividade: a, quando: a.prazo })
        }
        const criada = +new Date(a.publicar_em ?? a.criado_em)
        if (a.autor !== auth.user.id && criada <= agora && criada > agora - 5 * 864e5) out.push({ chave: `n-${a.id}`, tipo: 'nova', atividade: a, quando: a.publicar_em ?? a.criado_em })
      }
      // Prazos: o que vence antes vem primeiro. Novidades: a mais recente primeiro.
      lista.value = [
        ...out.filter((n) => n.tipo === 'prazo').sort((x, y) => x.quando.localeCompare(y.quando)),
        ...out.filter((n) => n.tipo === 'nova').sort((x, y) => y.quando.localeCompare(x.quando)),
      ]
      ultima = agora
    } catch {
      /* mantém a lista anterior */
    } finally {
      carregando.value = false
    }
  }

  const naoLidas = computed(() => lista.value.filter((n) => !lidos.value.has(n.chave)))
  const lida = (n: Notificacao) => lidos.value.has(n.chave)
  function marcar(n: Notificacao) {
    if (lidos.value.has(n.chave)) return
    lidos.value = new Set([...lidos.value, n.chave])
    guardar()
  }
  function marcarTodas() {
    lidos.value = new Set([...lidos.value, ...lista.value.map((n) => n.chave)])
    guardar()
  }

  return { lista, naoLidas, carregando, carregar, lida, marcar, marcarTodas }
}
