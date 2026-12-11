/** Catálogo dos blocos de conteúdo das atividades: nomes, ícones, grupos e dados iniciais. */
import type { IconName } from '@/components/kit/icons'
import type { Bloco } from '@/api/sala'

export type TipoBloco =
  | 'text' | 'heading' | 'markdown' | 'quote'
  | 'code' | 'terminal'
  | 'image' | 'gallery' | 'video' | 'file' | 'embed'
  | 'list' | 'steps' | 'checklist' | 'table' | 'accordion' | 'divider'
  | 'alert' | 'link' | 'links' | 'question'

export type GrupoBloco = 'texto' | 'codigo' | 'midia' | 'estrutura' | 'interativo'

export interface InfoBloco { tipo: TipoBloco; nome: string; desc: string; icone: IconName; grupo: GrupoBloco }

export const GRUPOS: { id: GrupoBloco; nome: string }[] = [
  { id: 'interativo', nome: 'Questões e destaques' },
  { id: 'texto', nome: 'Texto' },
  { id: 'midia', nome: 'Mídia' },
  { id: 'estrutura', nome: 'Estrutura' },
  { id: 'codigo', nome: 'Código' },
]

export const BLOCOS: InfoBloco[] = [
  { tipo: 'question', nome: 'Questão', desc: 'Múltipla escolha, V ou F, discursiva ou código', icone: 'help', grupo: 'interativo' },
  { tipo: 'alert', nome: 'Destaque', desc: 'Caixa de dica, atenção ou erro comum', icone: 'alert', grupo: 'interativo' },
  { tipo: 'link', nome: 'Link', desc: 'Um link com descrição', icone: 'link', grupo: 'interativo' },
  { tipo: 'links', nome: 'Referências', desc: 'Vários links externos', icone: 'globe', grupo: 'interativo' },
  { tipo: 'text', nome: 'Parágrafo', desc: 'Texto corrido', icone: 'fileText', grupo: 'texto' },
  { tipo: 'heading', nome: 'Título', desc: 'Título de seção', icone: 'heading', grupo: 'texto' },
  { tipo: 'markdown', nome: 'Markdown', desc: 'Texto com negrito, listas e links', icone: 'hash', grupo: 'texto' },
  { tipo: 'quote', nome: 'Citação', desc: 'Citação com autor', icone: 'quote', grupo: 'texto' },
  { tipo: 'image', nome: 'Imagem', desc: 'Envie ou cole o link de uma imagem', icone: 'image', grupo: 'midia' },
  { tipo: 'gallery', nome: 'Galeria', desc: 'Várias imagens com legenda', icone: 'grid', grupo: 'midia' },
  { tipo: 'video', nome: 'Vídeo', desc: 'YouTube, Vimeo ou arquivo', icone: 'play', grupo: 'midia' },
  { tipo: 'file', nome: 'Arquivo', desc: 'PDF, slides ou ZIP para baixar', icone: 'download', grupo: 'midia' },
  { tipo: 'embed', nome: 'Incorporar', desc: 'CodePen, Figma, formulário…', icone: 'screen', grupo: 'midia' },
  { tipo: 'list', nome: 'Lista', desc: 'Com marcadores ou numerada', icone: 'list', grupo: 'estrutura' },
  { tipo: 'steps', nome: 'Passo a passo', desc: 'Procedimento numerado', icone: 'layers', grupo: 'estrutura' },
  { tipo: 'checklist', nome: 'Checklist', desc: 'Itens para marcar', icone: 'checkSquare', grupo: 'estrutura' },
  { tipo: 'table', nome: 'Tabela', desc: 'Linhas e colunas', icone: 'grid', grupo: 'estrutura' },
  { tipo: 'accordion', nome: 'Sanfona', desc: 'Itens que abrem e fecham', icone: 'chevronDown', grupo: 'estrutura' },
  { tipo: 'divider', nome: 'Divisor', desc: 'Linha separadora', icone: 'minus', grupo: 'estrutura' },
  { tipo: 'code', nome: 'Código', desc: 'Trecho de código com linguagem', icone: 'code', grupo: 'codigo' },
  { tipo: 'terminal', nome: 'Terminal', desc: 'Comandos para rodar', icone: 'command', grupo: 'codigo' },
]

export const infoBloco = (tipo: string): InfoBloco =>
  BLOCOS.find((b) => b.tipo === tipo) ?? { tipo: tipo as TipoBloco, nome: tipo, desc: '', icone: 'fileText', grupo: 'texto' }

export type ModoQuestao = 'multipla_escolha' | 'verdadeiro_falso' | 'discursiva' | 'programacao'
export const MODOS: { id: ModoQuestao; nome: string; automatica: boolean }[] = [
  { id: 'multipla_escolha', nome: 'Múltipla escolha', automatica: true },
  { id: 'verdadeiro_falso', nome: 'Verdadeiro ou falso', automatica: true },
  { id: 'discursiva', nome: 'Discursiva', automatica: false },
  { id: 'programacao', nome: 'Programação', automatica: false },
]
export const nomeModo = (m: unknown) => MODOS.find((x) => x.id === m)?.nome ?? 'Discursiva'

export const TIPOS_DESTAQUE = [
  { id: 'info', nome: 'Informação', icone: 'info' },
  { id: 'dica', nome: 'Dica', icone: 'zap' },
  { id: 'atencao', nome: 'Atenção', icone: 'alert' },
  { id: 'erro', nome: 'Erro comum', icone: 'ban' },
] as const satisfies readonly { id: string; nome: string; icone: IconName }[]

export const LINGUAGENS = ['javascript', 'typescript', 'python', 'html', 'css', 'vue', 'sql', 'java', 'c', 'bash', 'json', 'texto']

const PADRAO: Record<TipoBloco, () => Record<string, unknown>> = {
  text: () => ({ content: '' }),
  heading: () => ({ content: '', level: 2 }),
  markdown: () => ({ content: '' }),
  quote: () => ({ content: '', author: '' }),
  code: () => ({ content: '', language: 'javascript' }),
  terminal: () => ({ commands: [''] }),
  image: () => ({ url: '', alt: '', caption: '' }),
  gallery: () => ({ images: [{ url: '', caption: '' }] }),
  video: () => ({ url: '', title: '' }),
  file: () => ({ url: '', label: '', desc: '' }),
  embed: () => ({ url: '', title: '', height: 420 }),
  list: () => ({ items: [''], ordered: false }),
  steps: () => ({ steps: [{ title: '', desc: '' }] }),
  checklist: () => ({ items: [{ text: '' }] }),
  table: () => ({ rows: [['', ''], ['', '']], hasHeader: true }),
  accordion: () => ({ items: [{ title: '', content: '' }] }),
  divider: () => ({}),
  alert: () => ({ content: '', tipo: 'info' }),
  link: () => ({ url: '', label: '', desc: '' }),
  links: () => ({ links: [{ title: '', url: '', desc: '' }] }),
  question: () => ({
    enunciado: '', modo: 'multipla_escolha', pontos: 1,
    alternativas: [{ texto: '' }, { texto: '' }, { texto: '' }], correta: 0,
    respostaVf: true, linguagem: 'javascript', codigoEsperado: '', respostaEsperada: '', explicacao: '',
  }),
}

let seq = 0
/** Chave local estável para o v-for do editor (o id do servidor só existe depois de salvar). */
export const chaveLocal = () => `novo-${++seq}`

export function novoBloco(tipo: TipoBloco): Bloco & { _k: string } {
  return { tipo, dados: PADRAO[tipo](), _k: chaveLocal() }
}

/** Questões em ordem, já numeradas (para o cabeçalho "Questão 3 de 8"). */
export function numerarQuestoes<B extends Bloco>(blocos: B[], chave: (b: B) => number | string = (b) => b.id ?? -1) {
  const mapa = new Map<number | string, number>()
  let n = 0
  for (const b of blocos) if (b.tipo === 'question') mapa.set(chave(b), ++n)
  return mapa
}

/** Link de vídeo do YouTube ou Vimeo vira link de incorporação; arquivo comum continua igual. */
export function videoEmbed(url: string): { tipo: 'iframe' | 'arquivo'; src: string } | null {
  if (!url) return null
  const yt = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(url)
  if (yt) return { tipo: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt[1]}` }
  const vm = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url)
  if (vm) return { tipo: 'iframe', src: `https://player.vimeo.com/video/${vm[1]}` }
  return { tipo: 'arquivo', src: url }
}

/** Só aceita http(s) em src/href que vêm do conteúdo. */
export const urlSegura = (u: unknown) => (typeof u === 'string' && /^https?:\/\//i.test(u.trim()) ? u.trim() : '')
