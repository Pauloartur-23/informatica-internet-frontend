/** Ajudantes das telas de notas e boletim. */
import type { CalculoNotas, ConfigNotas, EstadoNota, NotasTurma, SituacaoNota } from '@/api/sala'
import { downloadCsv } from './download'

export const fmtNota = (n: string | number | null | undefined) =>
  n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 })

export const SITUACAO: Record<SituacaoNota, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }> = {
  aprovado: { label: 'Aprovado', tone: 'success' },
  abaixo_da_media: { label: 'Abaixo da média', tone: 'warning' },
  reprovado: { label: 'Reprovado', tone: 'danger' },
  sem_notas: { label: 'Sem notas ainda', tone: 'neutral' },
}

export const ESTADO: Record<EstadoNota, string> = {
  corrigida: 'Corrigida',
  aguardando: 'Aguardando correção',
  perdida: 'Não entregue',
  pendente: 'A fazer',
}

export const CALCULOS: { id: CalculoNotas; nome: string; desc: string }[] = [
  { id: 'media_ponderada', nome: 'Média ponderada', desc: 'Cada período tem um peso. Ex.: 1º tri peso 3, 2º peso 3, 3º peso 4.' },
  { id: 'media_simples', nome: 'Média simples', desc: 'Todos os períodos valem o mesmo.' },
  { id: 'soma', nome: 'Soma', desc: 'As notas dos períodos se somam. Ex.: 30 + 30 + 40 = 100.' },
]

/** Quanto cada período pesa na nota final, em porcentagem. */
export function pesoPct(c: Pick<ConfigNotas, 'calculo_notas' | 'periodos'>, peso: string | number) {
  if (c.calculo_notas !== 'media_ponderada') return null
  const total = c.periodos.reduce((s, p) => s + Number(p.peso || 0), 0)
  return total ? Math.round((Number(peso || 0) / total) * 100) : 0
}

/** Barra de 0 a 100 para a nota na escala da turma. */
export const proporcao = (nota: string | null, maxima: string) =>
  nota === null ? 0 : Math.max(0, Math.min(100, (Number(nota) / Number(maxima || 10)) * 100))

/** Planilha (CSV com ; que o Excel abre direto) com as notas da turma. */
export function exportarNotas(dados: NotasTurma) {
  const per = dados.periodos.length ? dados.periodos.map((p) => ({ chave: String(p.id), nome: p.nome })) : [{ chave: 'geral', nome: 'Notas' }]
  const linhas = dados.alunos.map((a) => {
    const l: Record<string, string> = { Aluno: a.aluno.nome, 'E-mail': a.aluno.email }
    for (const p of per) l[p.nome] = fmtNota(a.notas_periodos[p.chave] ?? null)
    l.Final = fmtNota(a.final)
    l['Situação'] = SITUACAO[a.situacao].label
    return l
  })
  downloadCsv(`notas-${dados.turma_nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}.csv`, linhas)
}
