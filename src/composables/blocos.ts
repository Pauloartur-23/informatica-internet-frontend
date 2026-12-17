/** Catálogo dos blocos de conteúdo das atividades: nomes, ícones, grupos e dados iniciais. */
import type { IconName } from '@/components/kit/icons'
import type { Bloco } from '@/api/sala'

export type TipoBloco =
  | 'text' | 'heading' | 'markdown' | 'quote'
  | 'code' | 'terminal'
  | 'image' | 'gallery' | 'video' | 'pdf' | 'file' | 'embed'
  | 'list' | 'steps' | 'checklist' | 'table' | 'accordion' | 'divider'
  | 'alert' | 'link' | 'links' | 'question'
  | 'audio' | 'image_text' | 'flashcards' | 'timeline' | 'glossary' | 'compare' | 'button'
  | TipoExtra

/** Blocos didáticos mais novos; o formulário e a exibição ficam em BlocoEditorExtra/BlocoViewExtra. */
export const EXTRAS = [
  'summary', 'objectives', 'definition', 'formula', 'highlight', 'tabs', 'columns', 'cards',
  'stats', 'faq', 'spoiler', 'person', 'mindmap', 'countdown', 'map', 'practice',
] as const
export type TipoExtra = (typeof EXTRAS)[number]
export const ehExtra = (t: string): t is TipoExtra => (EXTRAS as readonly string[]).includes(t)

export type GrupoBloco = 'texto' | 'codigo' | 'midia' | 'estrutura' | 'interativo' | 'didatico'

export interface InfoBloco { tipo: TipoBloco; nome: string; desc: string; icone: IconName; grupo: GrupoBloco }

export const GRUPOS: { id: GrupoBloco; nome: string }[] = [
  { id: 'interativo', nome: 'Questões e destaques' },
  { id: 'didatico', nome: 'Para explicar' },
  { id: 'texto', nome: 'Texto' },
  { id: 'midia', nome: 'Mídia' },
  { id: 'estrutura', nome: 'Estrutura' },
  { id: 'codigo', nome: 'Código' },
]

export const BLOCOS: InfoBloco[] = [
  { tipo: 'question', nome: 'Questão', desc: 'Múltipla escolha, V ou F, discursiva ou código', icone: 'help', grupo: 'interativo' },
  { tipo: 'alert', nome: 'Destaque', desc: 'Caixa de dica, atenção ou erro comum', icone: 'alert', grupo: 'interativo' },
  { tipo: 'link', nome: 'Link', desc: 'Um link com descrição', icone: 'link', grupo: 'interativo' },
  { tipo: 'button', nome: 'Botão', desc: 'Um botão grande que leva a um link', icone: 'mousePointer', grupo: 'interativo' },
  { tipo: 'flashcards', nome: 'Cartões de estudo', desc: 'Pergunta na frente, resposta atrás', icone: 'layers', grupo: 'interativo' },
  { tipo: 'links', nome: 'Referências', desc: 'Vários links externos', icone: 'globe', grupo: 'interativo' },
  { tipo: 'summary', nome: 'Resumo', desc: 'Os pontos principais em poucas linhas', icone: 'list', grupo: 'didatico' },
  { tipo: 'objectives', nome: 'Objetivos', desc: 'O que o aluno vai aprender', icone: 'target', grupo: 'didatico' },
  { tipo: 'definition', nome: 'Definição', desc: 'Um conceito, o que é e um exemplo', icone: 'book', grupo: 'didatico' },
  { tipo: 'formula', nome: 'Fórmula', desc: 'Expressão grande com o significado de cada símbolo', icone: 'hash', grupo: 'didatico' },
  { tipo: 'highlight', nome: 'Frase em destaque', desc: 'Uma ideia grande para não esquecer', icone: 'quote', grupo: 'didatico' },
  { tipo: 'spoiler', nome: 'Resposta escondida', desc: 'Pergunta com a resposta que abre ao clicar', icone: 'eye', grupo: 'didatico' },
  { tipo: 'faq', nome: 'Perguntas frequentes', desc: 'Dúvidas comuns e as respostas', icone: 'help', grupo: 'didatico' },
  { tipo: 'practice', nome: 'Atividade prática', desc: 'Objetivo, materiais, passos e o que entregar', icone: 'wrench', grupo: 'didatico' },
  { tipo: 'mindmap', nome: 'Mapa de ideias', desc: 'Um tema no centro e os ramos em volta', icone: 'folderTree', grupo: 'didatico' },
  { tipo: 'stats', nome: 'Números', desc: 'Dados em destaque, como 70% ou 1.200', icone: 'chart', grupo: 'didatico' },
  { tipo: 'person', nome: 'Pessoa', desc: 'Autor, cientista ou convidado com foto', icone: 'user', grupo: 'didatico' },
  { tipo: 'countdown', nome: 'Contagem regressiva', desc: 'Quanto falta para uma data', icone: 'clock', grupo: 'didatico' },
  { tipo: 'tabs', nome: 'Abas', desc: 'Conteúdos lado a lado, um de cada vez', icone: 'sidebar', grupo: 'estrutura' },
  { tipo: 'columns', nome: 'Colunas', desc: 'Duas ou três colunas de texto', icone: 'columns', grupo: 'estrutura' },
  { tipo: 'cards', nome: 'Cartões', desc: 'Grade de cartões com título, texto e link', icone: 'apps', grupo: 'estrutura' },
  { tipo: 'map', nome: 'Mapa', desc: 'Um lugar no mapa', icone: 'pin', grupo: 'midia' },
  { tipo: 'text', nome: 'Parágrafo', desc: 'Texto corrido', icone: 'fileText', grupo: 'texto' },
  { tipo: 'heading', nome: 'Título', desc: 'Título de seção', icone: 'heading', grupo: 'texto' },
  { tipo: 'markdown', nome: 'Markdown', desc: 'Texto com negrito, listas e links', icone: 'hash', grupo: 'texto' },
  { tipo: 'quote', nome: 'Citação', desc: 'Citação com autor', icone: 'quote', grupo: 'texto' },
  { tipo: 'glossary', nome: 'Glossário', desc: 'Termos e o que significam', icone: 'book', grupo: 'texto' },
  { tipo: 'image', nome: 'Imagem', desc: 'Envie ou cole o link de uma imagem', icone: 'image', grupo: 'midia' },
  { tipo: 'image_text', nome: 'Imagem e texto', desc: 'Imagem de um lado, texto do outro', icone: 'columns', grupo: 'midia' },
  { tipo: 'gallery', nome: 'Galeria', desc: 'Várias imagens com legenda', icone: 'grid', grupo: 'midia' },
  { tipo: 'video', nome: 'Vídeo', desc: 'YouTube, Vimeo ou arquivo', icone: 'play', grupo: 'midia' },
  { tipo: 'audio', nome: 'Áudio', desc: 'Podcast, gravação ou música', icone: 'music', grupo: 'midia' },
  { tipo: 'pdf', nome: 'PDF', desc: 'Mostra o PDF dentro da atividade', icone: 'fileText', grupo: 'midia' },
  { tipo: 'file', nome: 'Arquivo', desc: 'PDF, slides ou ZIP para baixar', icone: 'download', grupo: 'midia' },
  { tipo: 'embed', nome: 'Incorporar', desc: 'CodePen, Figma, formulário…', icone: 'screen', grupo: 'midia' },
  { tipo: 'list', nome: 'Lista', desc: 'Com marcadores ou numerada', icone: 'list', grupo: 'estrutura' },
  { tipo: 'steps', nome: 'Passo a passo', desc: 'Procedimento numerado', icone: 'layers', grupo: 'estrutura' },
  { tipo: 'checklist', nome: 'Checklist', desc: 'Itens para marcar', icone: 'checkSquare', grupo: 'estrutura' },
  { tipo: 'table', nome: 'Tabela', desc: 'Linhas e colunas', icone: 'grid', grupo: 'estrutura' },
  { tipo: 'accordion', nome: 'Sanfona', desc: 'Itens que abrem e fecham', icone: 'chevronDown', grupo: 'estrutura' },
  { tipo: 'timeline', nome: 'Linha do tempo', desc: 'Datas e acontecimentos em ordem', icone: 'history', grupo: 'estrutura' },
  { tipo: 'compare', nome: 'Comparação', desc: 'Dois lados, lado a lado', icone: 'columns', grupo: 'estrutura' },
  { tipo: 'divider', nome: 'Divisor', desc: 'Linha separadora', icone: 'minus', grupo: 'estrutura' },
  { tipo: 'code', nome: 'Código', desc: 'Trecho de código com linguagem', icone: 'code', grupo: 'codigo' },
  { tipo: 'terminal', nome: 'Terminal', desc: 'Comandos para rodar', icone: 'command', grupo: 'codigo' },
]

export const infoBloco = (tipo: string): InfoBloco =>
  BLOCOS.find((b) => b.tipo === tipo) ?? { tipo: tipo as TipoBloco, nome: tipo, desc: '', icone: 'fileText', grupo: 'texto' }

export type ModoQuestao = 'multipla_escolha' | 'verdadeiro_falso' | 'associacao' | 'lacunas' | 'ordenar' | 'discursiva' | 'programacao'
export const MODOS: { id: ModoQuestao; nome: string; automatica: boolean }[] = [
  { id: 'multipla_escolha', nome: 'Múltipla escolha', automatica: true },
  { id: 'verdadeiro_falso', nome: 'Verdadeiro ou falso', automatica: true },
  { id: 'associacao', nome: 'Ligar colunas', automatica: true },
  { id: 'lacunas', nome: 'Completar lacunas', automatica: true },
  { id: 'ordenar', nome: 'Ordenar', automatica: true },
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

/** Fontes que o professor pode escolher em títulos e parágrafos. */
export const FONTES = [
  { id: 'display', nome: 'Bricolage', css: 'var(--font-display)' },
  { id: 'text', nome: 'Padrão', css: 'var(--font-text)' },
  { id: 'serif', nome: 'Instrument Serif', css: 'var(--font-serif)' },
  { id: 'livro', nome: 'Georgia', css: 'Georgia, "Times New Roman", serif' },
  { id: 'sistema', nome: 'Sistema', css: 'system-ui, -apple-system, "Segoe UI", Arial, sans-serif' },
  { id: 'mono', nome: 'JetBrains Mono', css: 'var(--font-mono)' },
] as const
/** Tamanhos prontos (em px). O professor também pode digitar um valor exato. */
export const TAMANHOS_TITULO = [{ id: 'g', nome: 'Grande', px: 40 }, { id: 'm', nome: 'Médio', px: 30 }, { id: 'p', nome: 'Pequeno', px: 22 }] as const
export const TAMANHOS_TEXTO = [{ id: 'g', nome: 'Grande', px: 20 }, { id: 'm', nome: 'Médio', px: 17 }, { id: 'p', nome: 'Pequeno', px: 15 }] as const

/** Cores de texto que o professor pode usar (sem verde). */
export const CORES_TEXTO = [
  { id: '', nome: 'Padrão', css: '' },
  { id: 'azul', nome: 'Azul', css: 'oklch(68% 0.16 255)' },
  { id: 'roxo', nome: 'Roxo', css: 'oklch(66% 0.17 300)' },
  { id: 'rosa', nome: 'Rosa', css: 'oklch(70% 0.17 350)' },
  { id: 'vermelho', nome: 'Vermelho', css: 'oklch(64% 0.2 25)' },
  { id: 'laranja', nome: 'Laranja', css: 'oklch(74% 0.16 55)' },
  { id: 'amarelo', nome: 'Amarelo', css: 'oklch(84% 0.15 90)' },
  { id: 'cinza', nome: 'Cinza', css: 'var(--color-text-muted)' },
] as const
export const ALINHAMENTOS = [
  { id: 'start', nome: 'À esquerda', icone: 'alignLeft' },
  { id: 'center', nome: 'Centralizado', icone: 'alignCenter' },
  { id: 'end', nome: 'À direita', icone: 'alignRight' },
  { id: 'justify', nome: 'Justificado', icone: 'alignJustify' },
] as const satisfies readonly { id: string; nome: string; icone: IconName }[]
/** Blocos que aceitam fonte, tamanho, negrito, cor e alinhamento. */
export const FORMATAVEIS: readonly string[] = ['summary', 'objectives', 'definition', 'highlight', 'columns', 'faq', 'text', 'heading', 'quote', 'list', 'markdown', 'alert', 'steps', 'glossary', 'timeline', 'compare', 'image_text']

/** Estilo inline do texto de um bloco: fonte, tamanho, negrito, itálico, sublinhado, cor e alinhamento. */
export function estiloTexto(dados: Record<string, unknown>, titulo: boolean): Record<string, string> {
  const out: Record<string, string> = {}
  const fonte = FONTES.find((f) => f.id === dados.fonte)
  if (fonte) out.fontFamily = fonte.css
  const lista = titulo ? TAMANHOS_TITULO : TAMANHOS_TEXTO
  const pronto = lista.find((t) => t.id === dados.tamanho)
  const px = pronto ? pronto.px : Number(dados.tamanho)
  if (Number.isFinite(px) && px >= 10 && px <= 120) out.fontSize = `min(${px}px, calc(${(px * 0.55).toFixed(1)}px + 3vw))`
  if (dados.negrito === true) out.fontWeight = '700'
  else if (dados.negrito === false && titulo) out.fontWeight = '500'
  if (dados.italico) out.fontStyle = 'italic'
  if (dados.sublinhado) { out.textDecoration = 'underline'; out.textUnderlineOffset = '0.18em' }
  const cor = CORES_TEXTO.find((c) => c.id && c.id === dados.cor)
  if (cor) out.color = cor.css
  if (typeof dados.alinhar === 'string' && ALINHAMENTOS.some((a) => a.id === dados.alinhar)) out.textAlign = dados.alinhar
  return out
}

export const LINGUAGENS = ['javascript', 'typescript', 'python', 'html', 'css', 'vue', 'sql', 'java', 'c', 'bash', 'json', 'texto']

const PADRAO: Record<TipoBloco, () => Record<string, unknown>> = {
  text: () => ({ content: '', fonte: 'text', tamanho: 'm' }),
  heading: () => ({ content: '', level: 2, fonte: 'display', tamanho: 'g' }),
  markdown: () => ({ content: '' }),
  quote: () => ({ content: '', author: '' }),
  code: () => ({ content: '', language: 'javascript' }),
  terminal: () => ({ commands: [''] }),
  image: () => ({ url: '', alt: '', caption: '' }),
  gallery: () => ({ images: [{ url: '', caption: '' }] }),
  video: () => ({ url: '', title: '' }),
  pdf: () => ({ url: '', title: '', height: 640 }),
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
  audio: () => ({ url: '', title: '' }),
  image_text: () => ({ url: '', alt: '', title: '', content: '', lado: 'esquerda' }),
  flashcards: () => ({ cards: [{ frente: '', verso: '' }, { frente: '', verso: '' }] }),
  timeline: () => ({ items: [{ data: '', title: '', desc: '' }] }),
  glossary: () => ({ items: [{ termo: '', definicao: '' }] }),
  compare: () => ({ esquerda: { title: '', items: [''] }, direita: { title: '', items: [''] } }),
  button: () => ({ url: '', label: '', desc: '' }),
  summary: () => ({ title: 'Em resumo', items: ['', ''] }),
  objectives: () => ({ title: 'Ao final, você vai saber', items: ['', ''] }),
  definition: () => ({ termo: '', classe: '', definicao: '', exemplo: '' }),
  formula: () => ({ expressao: '', legenda: '', variaveis: [{ simbolo: '', significado: '' }] }),
  highlight: () => ({ content: '', author: '' }),
  tabs: () => ({ tabs: [{ title: 'Aba 1', content: '' }, { title: 'Aba 2', content: '' }] }),
  columns: () => ({ cols: [{ title: '', content: '' }, { title: '', content: '' }] }),
  cards: () => ({ items: [{ title: '', desc: '', url: '', imagem: '' }, { title: '', desc: '', url: '', imagem: '' }, { title: '', desc: '', url: '', imagem: '' }] }),
  stats: () => ({ items: [{ valor: '', rotulo: '' }, { valor: '', rotulo: '' }, { valor: '', rotulo: '' }] }),
  faq: () => ({ items: [{ pergunta: '', resposta: '' }] }),
  spoiler: () => ({ pergunta: '', resposta: '', rotulo: 'Ver resposta' }),
  person: () => ({ nome: '', papel: '', foto: '', bio: '', url: '' }),
  mindmap: () => ({ centro: '', ramos: [{ title: '', items: [''] }, { title: '', items: [''] }, { title: '', items: [''] }] }),
  countdown: () => ({ title: '', data: '' }),
  map: () => ({ local: '', zoom: 15, legenda: '' }),
  practice: () => ({ title: '', objetivo: '', tempo: '', materiais: [''], passos: [''], entrega: '' }),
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
