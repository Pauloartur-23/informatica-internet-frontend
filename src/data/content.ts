/** Textos da página inicial. Frases curtas, do jeito que um professor falaria. */
import type { Bloco } from '@/api/sala'
import { fotosHome } from './capas'
import { desenhosHome, ilustracoesHome } from './desenhos'

/**
 * Imagens da home: 'ilustracao' (desenhos do ChatGPT com fundo transparente), 'desenho' (SVGs feitos à mão)
 * ou 'foto' (fotos do Cloudinary). Basta trocar aqui.
 */
const ESTILO_IMAGENS = 'ilustracao' as 'ilustracao' | 'desenho' | 'foto'
const img = { ilustracao: ilustracoesHome, desenho: desenhosHome, foto: fotosHome }[ESTILO_IMAGENS]

export const home = {
  /** true quando as imagens da home são ilustrações com fundo transparente. */
  ilustracao: ESTILO_IMAGENS === 'ilustracao',
  hero: {
    title: 'A sala de aula',
    highlight: 'do seu jeito.',
    lead: 'Crie a turma, passe o código e lance aula, tarefa ou prova. Sem PDF perdido no grupo e sem planilha de nota.',
    primary: { label: 'Criar minha turma', to: '/cadastro' },
    secondary: { label: 'Tenho um código', to: '/turmas?entrar=1' },
    image: img.hero.src,
    imageAlt: img.hero.alt,
  },
  marquee: ['GR9-V9V', 'Prova 1 · 40 min', 'Lista de exercícios', 'v-for ou v-if?', 'Entregue às 23:58', 'Nota liberada', 'Aula 3 · Rotas', 'npm run dev'],

  passos: [
    { n: '1', titulo: 'Crie a turma', texto: 'Nome, matéria e uma cor. Você vira o professor na hora e a turma ganha um código de seis letras.', detalhes: ['Leva menos de um minuto', 'Capa com a cor da matéria', 'Pode chamar outro professor'] },
    { n: '2', titulo: 'Passe o código', texto: 'Escreva no quadro ou mande o link no grupo. O aluno cria a conta, digita o código e já está dentro.', detalhes: ['Não precisa de e-mail da escola', 'Link direto para o grupo', 'Troque o código quando quiser'] },
    { n: '3', titulo: 'Lance a atividade', texto: 'Aula, tarefa ou prova, com prazo. O mural avisa a turma e deixa no topo o que vence primeiro.', detalhes: ['Texto, código, vídeo e imagem', 'Rascunho até você publicar', 'Prazo com aviso no mural'] },
    { n: '4', titulo: 'Corrija e libere a nota', texto: 'As objetivas se corrigem sozinhas. Você revisa as discursivas e libera as notas quando quiser.', detalhes: ['Objetivas corrigidas na hora', 'Comentário em cada entrega', 'Nota liberada de uma vez'] },
  ],

  publicos: [
    {
      foto: fotosHome.professor,
      quem: 'Para quem dá aula',
      titulo: 'Menos tempo corrigindo, mais tempo ensinando',
      itens: ['Objetivas se corrigem sozinhas', 'Duplique a aula do ano passado', 'Rascunho até você publicar', 'Uma turma por matéria, quantas quiser'],
    },
    {
      foto: fotosHome.aluno,
      quem: 'Para quem estuda',
      titulo: 'Tudo da matéria num lugar só',
      itens: ['Prazo e nota na mesma tela', 'Resposta salva sozinha', 'Código copiável e vídeo sem sair da aula', 'Funciona no celular do ônibus'],
    },
  ],

  prova: {
    pontos: [
      { icone: 'lock' as const, titulo: 'A resposta certa fica no servidor', texto: 'Nem escondida no código da página. Abrir o inspecionar do navegador não adianta.' },
      { icone: 'eye' as const, titulo: 'As questões só aparecem quando começa', texto: 'Antes, o aluno vê só as regras. O relógio corre a partir do clique.' },
      { icone: 'refresh' as const, titulo: 'Cada um recebe uma ordem', texto: 'Embaralhe as questões e o colega do lado não ajuda muito.' },
      { icone: 'clock' as const, titulo: 'A nota sai quando você quiser', texto: 'Logo depois de enviar, depois do prazo ou só quando você liberar.' },
    ],
    foto: img.prova,
  },

  turma: {
    foto: img.turma,
    frase: 'Nasceu num curso técnico de Informática para Internet, de professor para professor.',
    origem: 'Técnico em Informática para Internet · IFC Campus Araquari',
  },

  /** Desenho ao lado das perguntas (só no modo ilustração, quando existir). */
  duvida: (ESTILO_IMAGENS === 'ilustracao' ? ilustracoesHome.duvida : undefined) as { src: string; width: number; height: number; alt: string } | undefined,

  perguntas: [
    { p: 'Quanto custa?', r: 'Nada. Professor e aluno usam de graça.' },
    { p: 'O aluno precisa de e-mail da escola?', r: 'Não. Qualquer e-mail serve, ou a conta do Google. Depois é só digitar o código da turma.' },
    { p: 'Dá para o aluno ver as respostas da prova?', r: 'Não. O gabarito não sai do servidor até você liberar o resultado. Nem quem sabe mexer no navegador consegue.' },
    { p: 'E se a internet cair no meio da prova?', r: 'As respostas são salvas sozinhas enquanto o aluno responde. É só voltar para a página e continuar. O tempo continua contando.' },
    { p: 'Posso ter mais de um professor na turma?', r: 'Pode. Na aba Pessoas, transforme qualquer aluno em professor.' },
    { p: 'Funciona no celular?', r: 'Funciona. Todas as telas foram pensadas primeiro para o celular.' },
  ],
}

/** Atividades de exemplo da seção "Tipos de atividade", mostradas com os mesmos blocos do app. */
export const exemplos: { id: 'material' | 'tarefa' | 'prova'; nome: string; titulo: string; meta: string; blocos: Bloco[] }[] = [
  {
    id: 'material',
    nome: 'Material',
    titulo: 'Aula 3 · Rotas com vue-router',
    meta: 'Unidade 2 · 15 min de leitura',
    blocos: [
      { id: 101, tipo: 'text', dados: { content: 'Cada página do app vira uma rota. O router troca o componente sem recarregar a página.' } },
      { id: 102, tipo: 'code', dados: { language: 'ts', content: "const routes = [\n  { path: '/', component: Home },\n  { path: '/turmas/:id', component: Turma },\n]" } },
      { id: 103, tipo: 'alert', dados: { tipo: 'dica', content: 'Use :id na rota e receba o valor como prop com props: true.' } },
    ],
  },
  {
    id: 'tarefa',
    nome: 'Tarefa',
    titulo: 'Lista 2 · Props e emits',
    meta: 'Prazo sexta, 23:59 · vale 10',
    blocos: [
      { id: 201, tipo: 'steps', dados: { steps: [{ title: 'Crie o componente Contador', desc: '' }, { title: 'Receba o valor inicial por prop', desc: '' }, { title: 'Avise o pai com emit', desc: '' }] } },
      { id: 202, tipo: 'question', dados: { enunciado: 'Explique com suas palavras quando usar emit.', modo: 'discursiva', pontos: 2 } },
    ],
  },
  {
    id: 'prova',
    nome: 'Prova',
    titulo: 'Prova 1 · Componentes',
    meta: '40 min · 1 tentativa · questões embaralhadas',
    blocos: [
      { id: 301, tipo: 'question', dados: { enunciado: 'Qual diretiva repete elementos?', modo: 'multipla_escolha', pontos: 1, alternativas: [{ texto: 'v-if' }, { texto: 'v-for' }, { texto: 'v-model' }] } },
    ],
  },
]
