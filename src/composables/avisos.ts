/**
 * Notificações da área logada:
 * - as do servidor (atividade nova, aviso no mural, comentário, correção, entrega, alguém entrou, quiz ao vivo);
 * - os prazos dos próximos 7 dias, montados a partir das atividades.
 * Com "Avisar neste aparelho" ligado, o navegador recebe push mesmo com a Sala fechada (quando o servidor tem chave).
 */
import { computed, ref } from 'vue'
import { atividadesApi, notificacoesApi, type TipoNotificacao } from '@/api/sala'
import { useAuthStore } from '@/stores/auth'

export type GrupoAviso = 'prazo' | 'nova'
export interface Notificacao {
  chave: string
  grupo: GrupoAviso
  tipo: TipoNotificacao | 'prazo'
  acao: string
  titulo: string
  turmaId: number | null
  turmaNome: string
  quando: string
  link: string
  servidor?: number
  lida?: boolean
}

const ACAO: Record<TipoNotificacao, string> = {
  atividade: 'Atividade nova', aviso: 'Aviso no mural', comentario: 'Comentário', correcao: 'Correção devolvida',
  entrega: 'Entrega recebida', membro: 'Novo na turma', aovivo: 'Ao vivo agora', mensagem: 'Mensagem no grupo', convite: 'Convite',
}
const TIPO_PRAZO: Record<string, string> = { tarefa: 'Tarefa', prova: 'Prova' }

const CHAVE = 'sala:avisos-lidos'
const lerLidos = (): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as string[]) } catch { return new Set() }
}
const lista = ref<Notificacao[]>([])
const lidos = ref<Set<string>>(lerLidos())
const carregando = ref(false)
let ultima = 0
const vistos = new Set<number>()
function guardar() {
  try { localStorage.setItem(CHAVE, JSON.stringify([...lidos.value].slice(-300))) } catch { /* sem storage */ }
}

/* Avisos no aparelho */
const CHAVE_APARELHO = 'sala:avisar-aparelho'
export const avisarNoAparelho = ref(lerBool(CHAVE_APARELHO))
function lerBool(k: string) { try { return localStorage.getItem(k) === '1' } catch { return false } }
export const suportaAvisoNoAparelho = typeof window !== 'undefined' && 'Notification' in window

function b64ParaBytes(b64: string) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}
/** Inscreve este navegador no push do servidor (se o servidor tiver chave). Sem chave, fica só o aviso com a aba aberta. */
async function inscreverPush() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
    const { chave } = await notificacoesApi.chavePush()
    if (!chave) return
    const reg = await navigator.serviceWorker.ready
    const insc = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ParaBytes(chave) }))
    await notificacoesApi.inscreverPush(insc.toJSON())
  } catch { /* sem push: segue com o aviso de aba aberta */ }
}
export async function ligarAvisoNoAparelho(ligar: boolean) {
  if (ligar && suportaAvisoNoAparelho && Notification.permission !== 'granted') {
    ligar = (await Notification.requestPermission()) === 'granted'
  }
  avisarNoAparelho.value = ligar
  try { localStorage.setItem(CHAVE_APARELHO, ligar ? '1' : '0') } catch { /* sem storage */ }
  if (ligar) inscreverPush()
  return ligar
}
async function notificarAbaAberta(novas: Notificacao[]) {
  if (!avisarNoAparelho.value || !suportaAvisoNoAparelho || Notification.permission !== 'granted' || !novas.length) return
  // Se o push está ativo, o próprio servidor já avisa: não repete.
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
  if (reg && (await reg.pushManager?.getSubscription())) return
  for (const n of novas.slice(0, 3)) {
    try {
      const opcoes = { body: `${n.titulo}${n.turmaNome ? ` · ${n.turmaNome}` : ''}`, icon: '/icons/icone-192.png', tag: n.chave, data: { url: n.link } }
      if (reg) await reg.showNotification(n.acao, opcoes)
      else new Notification(n.acao, opcoes)
    } catch { /* navegador recusou */ }
  }
}

export function useAvisos() {
  const auth = useAuthStore()

  async function carregar(force = false) {
    if (!auth.user || carregando.value || (!force && Date.now() - ultima < 30_000)) return
    carregando.value = true
    try {
      const agora = Date.now()
      const [servidor, atividades] = await Promise.all([
        notificacoesApi.listar().catch(() => ({ nao_lidas: 0, itens: [] })),
        atividadesApi.listar({ status: 'publicada' }).catch(() => []),
      ])
      const prazos: Notificacao[] = atividades
        .filter((a) => a.prazo && a.tipo !== 'material' && +new Date(a.prazo) > agora && +new Date(a.prazo) < agora + 7 * 864e5)
        .map((a) => ({
          chave: `p-${a.id}`, grupo: 'prazo', tipo: 'prazo', acao: `${TIPO_PRAZO[a.tipo] ?? 'Atividade'} vence em breve`, titulo: a.titulo,
          turmaId: a.turma, turmaNome: a.turma_nome, quando: a.prazo!, link: `/turmas/${a.turma}/atividades/${a.id}`,
        }))
      const novidades: Notificacao[] = servidor.itens.map((n) => ({
        chave: `s-${n.id}`, grupo: 'nova', tipo: n.tipo, acao: ACAO[n.tipo] ?? 'Novidade', titulo: n.titulo.replace(/^[^:]+: /, ''),
        turmaId: n.turma, turmaNome: n.turma_nome || n.texto, quando: n.mostrar_em, link: n.link, servidor: n.id, lida: n.lida,
      }))
      // Avisa no aparelho só do que chegou depois da primeira carga.
      const chegaram = ultima ? novidades.filter((n) => !n.lida && !vistos.has(n.servidor!)) : []
      novidades.forEach((n) => vistos.add(n.servidor!))
      lista.value = [
        ...prazos.sort((x, y) => x.quando.localeCompare(y.quando)),
        ...novidades,
      ]
      ultima = agora
      notificarAbaAberta(chegaram)
    } finally {
      carregando.value = false
    }
  }

  const lida = (n: Notificacao) => (n.servidor ? !!n.lida : lidos.value.has(n.chave))
  const naoLidas = computed(() => lista.value.filter((n) => !lida(n)))
  function marcar(n: Notificacao) {
    if (lida(n)) return
    if (n.servidor) {
      n.lida = true
      notificacoesApi.lida(n.servidor).catch(() => {})
    } else {
      lidos.value = new Set([...lidos.value, n.chave])
      guardar()
    }
  }
  function marcarTodas() {
    lista.value.forEach((n) => { if (n.servidor) n.lida = true })
    lidos.value = new Set([...lidos.value, ...lista.value.filter((n) => !n.servidor).map((n) => n.chave)])
    guardar()
    notificacoesApi.lerTodas().catch(() => {})
  }

  return { lista, naoLidas, carregando, carregar, lida, marcar, marcarTodas }
}

/** Ao abrir a Sala com o aviso ligado, garante a inscrição de push (o navegador pode ter trocado). */
export function retomarPush() { if (avisarNoAparelho.value && suportaAvisoNoAparelho && Notification.permission === 'granted') inscreverPush() }
