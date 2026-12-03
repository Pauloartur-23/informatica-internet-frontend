/** Utilidades visuais das turmas: cor (matiz) estável, sem verde, e textos de tipo e status. */
import type { InjectionKey, Ref } from 'vue'
import type { StatusAtividade, TipoAtividade, Turma } from '@/api/sala'

/** Matizes permitidos para as turmas: azuis, roxos, rosas, vermelhos, laranjas e âmbar. Nada de verde. */
export const MATIZES = [255, 285, 320, 350, 20, 45, 70, 230] as const

export function turmaHue(turma: Pick<Turma, 'id' | 'cor'>): number {
  const salvo = Number(turma.cor)
  if (turma.cor && Number.isFinite(salvo)) return salvo
  return MATIZES[turma.id % MATIZES.length]!
}

export const tipoLabel: Record<TipoAtividade, string> = { material: 'Material', tarefa: 'Tarefa', prova: 'Prova' }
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
