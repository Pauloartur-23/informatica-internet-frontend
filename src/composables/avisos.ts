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

/* Avisos no aparelho (notificação do sistema): ligados em Configurações, só com permissão do navegador. */
const CHAVE_APARELHO = 'sala:avisar-aparelho'
const CHAVE_AVISADOS = 'sala:avisos-notificados'
export const avisarNoAparelho = ref(lerBool(CHAVE_APARELHO))
function lerBool(k: string) { try { return localStorage.getItem(k) === '1' } catch { return false } }
export const suportaAvisoNoAparelho = typeof window !== 'undefined' && 'Notification' in window
export async function ligarAvisoNoAparelho(ligar: boolean) {
  if (ligar && suportaAvisoNoAparelho && Notification.permission !== 'granted') {
    ligar = (await Notification.requestPermission()) === 'granted'
  }
  avisarNoAparelho.value = ligar
  try { localStorage.setItem(CHAVE_APARELHO, ligar ? '1' : '0') } catch { /* sem storage */ }
  return ligar
}
async function notificar(novas: Notificacao[]) {
  if (!avisarNoAparelho.value || !suportaAvisoNoAparelho || Notification.permission !== 'granted' || !novas.length) return
  let avisados: string[] = []
  try { avisados = JSON.parse(localStorage.getItem(CHAVE_AVISADOS) ?? '[]') } catch { /* vazio */ }
  const ja = new Set(avisados)
  const agora = Date.now()
  // Só o que é novo de verdade: atividade publicada agora ou prazo nas próximas 24 horas.
  const alvo = novas.filter((n) => !ja.has(n.chave) && (n.tipo === 'nova' || +new Date(n.quando) - agora < 864e5)).slice(0, 3)
  if (!alvo.length) return
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
  for (const n of alvo) {
    const titulo = n.tipo === 'nova' ? `Nova atividade em ${n.atividade.turma_nome}` : `Prazo chegando: ${n.atividade.titulo}`
    const corpo = n.tipo === 'nova' ? n.atividade.titulo : `Vence ${new Intl.DateTimeFormat('pt-BR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(n.quando))}`
    const dados = { url: `/turmas/${n.atividade.turma}/atividades/${n.atividade.id}` }
    try {
      if (reg) await reg.showNotification(titulo, { body: corpo, icon: '/icons/icone-192.png', badge: '/icons/icone-192.png', tag: n.chave, data: dados })
      else new Notification(titulo, { body: corpo, icon: '/icons/icone-192.png', tag: n.chave })
    } catch { /* navegador recusou */ }
    ja.add(n.chave)
  }
  try { localStorage.setItem(CHAVE_AVISADOS, JSON.stringify([...ja].slice(-300))) } catch { /* sem storage */ }
}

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
      const primeiraVez = ultima === 0
      ultima = agora
      // Na primeira carga só registra o que já existe; avisa do que aparecer depois.
      if (primeiraVez && !localStorage.getItem(CHAVE_AVISADOS)) {
        try { localStorage.setItem(CHAVE_AVISADOS, JSON.stringify(lista.value.map((n) => n.chave))) } catch { /* sem storage */ }
      } else {
        notificar(lista.value.filter((n) => !lidos.value.has(n.chave)))
      }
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
