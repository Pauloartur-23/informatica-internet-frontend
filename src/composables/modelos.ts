/** Modelos prontos de atividade: um esqueleto de blocos para começar mais rápido. */
import type { TipoAtividade } from '@/api/sala'
import { novoBloco, type TipoBloco } from './blocos'

type Parte = [TipoBloco, Record<string, unknown>?]
export interface Modelo { id: string; nome: string; desc: string; tipo: TipoAtividade; icone: 'book' | 'edit' | 'checkSquare' | 'layers' | 'zap'; partes: Parte[] }

const q = (enunciado: string, extra: Record<string, unknown> = {}): Parte => ['question', { enunciado, ...extra }]

export const MODELOS: Modelo[] = [
  {
    id: 'aula', nome: 'Aula expositiva', tipo: 'material', icone: 'book',
    desc: 'Objetivos, explicação com imagem, destaque e uma pergunta para fixar.',
    partes: [
      ['heading', { content: 'Objetivos da aula' }],
      ['list', { items: ['Entender…', 'Saber usar…', 'Praticar…'] }],
      ['heading', { content: 'Explicação' }],
      ['image_text', { title: 'O conceito principal', content: 'Explique aqui com suas palavras.' }],
      ['alert', { tipo: 'dica', content: 'Uma dica que ajuda a lembrar.' }],
      ['glossary', { items: [{ termo: 'Termo', definicao: 'O que significa' }] }],
      q('Para fixar: …', { modo: 'verdadeiro_falso', pontos: 0 }),
    ],
  },
  {
    id: 'lista', nome: 'Lista de exercícios', tipo: 'tarefa', icone: 'edit',
    desc: 'Instruções e cinco questões misturando objetivas e discursivas.',
    partes: [
      ['text', { content: 'Leia com atenção e responda todas as questões. Mostre o raciocínio nas discursivas.' }],
      q('Questão 1'), q('Questão 2'), q('Questão 3', { modo: 'verdadeiro_falso' }),
      q('Questão 4', { modo: 'discursiva', pontos: 2 }), q('Questão 5', { modo: 'discursiva', pontos: 2 }),
    ],
  },
  {
    id: 'prova', nome: 'Prova objetiva', tipo: 'prova', icone: 'checkSquare',
    desc: 'Dez questões de múltipla escolha, embaralhadas, com correção automática.',
    partes: [['alert', { tipo: 'atencao', content: 'Você tem um tempo para terminar. Não feche a página durante a prova.' }], ...Array.from({ length: 10 }, (_v, i) => q(`Questão ${i + 1}`))],
  },
  {
    id: 'trabalho', nome: 'Trabalho em grupo', tipo: 'tarefa', icone: 'layers',
    desc: 'Proposta, etapas com datas, checklist de entrega e critério de avaliação.',
    partes: [
      ['heading', { content: 'Proposta' }],
      ['text', { content: 'Descreva o que o grupo vai produzir.' }],
      ['timeline', { items: [{ data: 'Semana 1', title: 'Escolha do tema', desc: '' }, { data: 'Semana 2', title: 'Desenvolvimento', desc: '' }, { data: 'Semana 3', title: 'Apresentação', desc: '' }] }],
      ['checklist', { items: [{ text: 'Arquivo final em PDF' }, { text: 'Nome de todos do grupo' }, { text: 'Referências' }] }],
      ['table', { rows: [['Critério', 'Pontos'], ['Conteúdo', '4'], ['Organização', '3'], ['Apresentação', '3']], hasHeader: true }],
      q('Envie o link ou descreva o que o grupo fez.', { modo: 'discursiva', pontos: 10 }),
    ],
  },
  {
    id: 'revisao', nome: 'Revisão com flashcards', tipo: 'material', icone: 'zap',
    desc: 'Cartões de virar para estudar e um resumo comparando ideias.',
    partes: [
      ['heading', { content: 'Revisão' }],
      ['flashcards', { cards: [{ frente: 'Pergunta', verso: 'Resposta' }, { frente: 'Pergunta', verso: 'Resposta' }, { frente: 'Pergunta', verso: 'Resposta' }] }],
      ['compare', { esquerda: { title: 'Ideia A', items: [''] }, direita: { title: 'Ideia B', items: [''] } }],
    ],
  },
]

export function blocosDoModelo(m: Modelo) {
  return m.partes.map(([tipo, dados]) => {
    const b = novoBloco(tipo)
    Object.assign(b.dados, structuredClone(dados ?? {}))
    return b
  })
}
