/** Utilidades visuais das turmas: cor (matiz) estável, sem verde, e textos de tipo e status. */
import type { InjectionKey, Ref } from 'vue'
import type { FormatoAtividade, StatusAtividade, TipoAtividade, Turma } from '@/api/sala'

/** Matizes permitidos para as turmas: azuis, roxos, rosas, vermelhos, laranjas e âmbar. Nada de verde. */
export const MATIZES = [255, 285, 320, 350, 20, 45, 70, 230] as const

export function turmaHue(turma: Pick<Turma, 'id' | 'cor'>): number {
  const salvo = Number(turma.cor)
  if (turma.cor && Number.isFinite(salvo)) return salvo
  return MATIZES[turma.id % MATIZES.length]!
}

const PALAVRAS_SOLTAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'em'])
/** Sigla da turma, igual em todo lugar: "3º B · Desenvolvimento Web" vira 3B, "Lógica de Programação" vira LP. */
export function siglaTurma(nome: string) {
  const partes = nome.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p) && !PALAVRAS_SOLTAS.has(p.toLowerCase()))
  return partes.slice(0, 2).map((p) => p.match(/[\p{L}\d]/u)![0].toUpperCase()).join('') || nome.slice(0, 2).toUpperCase()
}

export const tipoLabel: Record<TipoAtividade, string> = { material: 'Material', tarefa: 'Tarefa', prova: 'Prova' }
export const formatoLabel: Record<FormatoAtividade, string> = { padrao: '', videoaula: 'Videoaula', aula_ao_vivo: 'Aula ao vivo', prova_ao_vivo: 'Prova ao vivo' }
/** Nome que aparece para o aluno: o formato quando existe, senão o tipo. */
export const nomeAtividade = (a: { tipo: TipoAtividade; formato?: FormatoAtividade }) =>
  (a.formato && a.formato !== 'padrao' ? formatoLabel[a.formato] : tipoLabel[a.tipo])
export const statusLabel: Record<StatusAtividade, string> = { rascunho: 'Rascunho', publicada: 'Publicada', arquivada: 'Arquivada' }

/** Link de convite que leva direto para a turma (entra depois de logar). */
export function linkConvite(codigo: string) {
  return `${location.origin}/convite/${codigo}`
}


/** O que a página da turma passa para as abas (mural, atividades, pessoas, ajustes). */
export interface TurmaContexto {
  turma: Ref<Turma>
  souProfessor: Ref<boolean>
  atualizar: (t: Turma) => void
}
export const TURMA_KEY: InjectionKey<TurmaContexto> = Symbol('turma')
