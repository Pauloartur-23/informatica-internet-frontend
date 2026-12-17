/**
 * Modelos prontos de atividade: um esqueleto de blocos já com exemplo, para o professor trocar o texto.
 * Cada modelo explica para que serve e quando usar; a prévia mostra os blocos como o aluno vê.
 */
import type { FormatoAtividade, TipoAtividade } from '@/api/sala'
import type { IconName } from '@/components/kit/icons'
import { novoBloco, type TipoBloco } from './blocos'

type Parte = [TipoBloco, Record<string, unknown>?]
export interface Modelo {
  id: string
  nome: string
  desc: string
  /** Explicação mais longa que aparece na prévia. */
  explica: string
  quando: string
  tipo: TipoAtividade
  formato?: FormatoAtividade
  icone: IconName
  partes: Parte[]
}

const me = (enunciado: string, alternativas: string[], correta: number, extra: Record<string, unknown> = {}): Parte => [
  'question',
  { enunciado, modo: 'multipla_escolha', pontos: 1, alternativas: alternativas.map((texto) => ({ texto })), correta, ...extra },
]
const vf = (enunciado: string, resposta: boolean, extra: Record<string, unknown> = {}): Parte => [
  'question',
  { enunciado, modo: 'verdadeiro_falso', pontos: 1, respostaVf: resposta, ...extra },
]
const disc = (enunciado: string, pontos = 2, extra: Record<string, unknown> = {}): Parte => [
  'question',
  { enunciado, modo: 'discursiva', pontos, respostaEsperada: '', ...extra },
]

export const MODELOS: Modelo[] = [
  // Material
  {
    id: 'aula', nome: 'Aula expositiva', tipo: 'material', icone: 'book',
    desc: 'Objetivos, explicação com imagem, definição e uma pergunta para fixar.',
    explica: 'Começa dizendo o que o aluno vai aprender, explica o conteúdo com imagem e texto, destaca o conceito principal e termina com uma pergunta rápida que não vale nota.',
    quando: 'Para apresentar um assunto novo.',
    partes: [
      ['objectives', { items: ['Explicar o que é um algoritmo', 'Reconhecer algoritmos no dia a dia', 'Escrever um algoritmo simples em passos'] }],
      ['heading', { content: 'O que é um algoritmo?', level: 2 }],
      ['image_text', { title: 'Uma receita de passos', content: 'Um algoritmo é uma sequência finita de instruções para resolver um problema. Uma receita de bolo é um ótimo exemplo: tem ingredientes (entrada), passos em ordem (processamento) e o bolo pronto (saída).' }],
      ['definition', { termo: 'Algoritmo', classe: 'Lógica', definicao: 'Sequência finita e ordenada de passos que resolve um problema.', exemplo: 'Os passos para trocar uma lâmpada.' }],
      ['alert', { tipo: 'dica', content: 'Se a ordem dos passos muda o resultado, a ordem faz parte do algoritmo.' }],
      vf('Todo algoritmo precisa terminar em algum momento.', true, { pontos: 0 }),
      ['summary', { items: ['Algoritmo é uma sequência de passos', 'Tem entrada, processamento e saída', 'A ordem importa'] }],
    ],
  },
  {
    id: 'apostila', nome: 'Apostila com abas', tipo: 'material', icone: 'sidebar',
    desc: 'Conteúdo dividido em abas, com glossário e referências no fim.',
    explica: 'Organiza um texto longo em abas (teoria, exemplos, exercícios resolvidos) para o aluno não se perder. No fim, um glossário e links para ir além.',
    quando: 'Para um capítulo inteiro de conteúdo.',
    partes: [
      ['heading', { content: 'Frações', level: 2 }],
      ['tabs', { tabs: [
        { title: 'Teoria', content: 'Uma fração representa **partes de um todo**. O número de cima é o *numerador* e o de baixo é o *denominador*.' },
        { title: 'Exemplos', content: '- 1/2 de uma pizza: duas fatias iguais, você pega uma\n- 3/4 de uma hora: 45 minutos' },
        { title: 'Resolvidos', content: '**Quanto é 1/2 + 1/4?**\n\nIguale os denominadores: 2/4 + 1/4 = **3/4**.' },
      ] }],
      ['glossary', { items: [{ termo: 'Numerador', definicao: 'Quantas partes você pegou' }, { termo: 'Denominador', definicao: 'Em quantas partes o todo foi dividido' }] }],
      ['links', { links: [{ title: 'Khan Academy: frações', url: 'https://pt.khanacademy.org/math/arithmetic/fraction-arithmetic', desc: 'Vídeos e exercícios' }] }],
    ],
  },
  {
    id: 'revisao', nome: 'Revisão com flashcards', tipo: 'material', icone: 'layers',
    desc: 'Resumo, cartões de virar e perguntas com resposta escondida.',
    explica: 'O aluno lê o resumo, testa a memória virando os cartões e confere se entendeu abrindo as respostas escondidas. Não vale nota.',
    quando: 'Na semana antes da prova.',
    partes: [
      ['summary', { title: 'O que cai na prova', items: ['Células animal e vegetal', 'Organelas e suas funções', 'Fotossíntese'] }],
      ['flashcards', { cards: [{ frente: 'Qual organela produz energia?', verso: 'A mitocôndria.' }, { frente: 'Onde acontece a fotossíntese?', verso: 'Nos cloroplastos.' }, { frente: 'O que a parede celular faz?', verso: 'Dá forma e proteção à célula vegetal.' }] }],
      ['compare', { esquerda: { title: 'Célula animal', items: ['Sem parede celular', 'Sem cloroplasto'] }, direita: { title: 'Célula vegetal', items: ['Com parede celular', 'Com cloroplasto'] } }],
      ['spoiler', { pergunta: 'Por que a célula vegetal precisa de cloroplasto e a animal não?', resposta: 'Porque a planta produz o próprio alimento pela fotossíntese; o animal se alimenta de outros seres.' }],
    ],
  },
  {
    id: 'roteiro', nome: 'Roteiro de laboratório', tipo: 'material', icone: 'wrench',
    desc: 'Atividade prática com materiais, passos, segurança e registro.',
    explica: 'Um roteiro de aula prática: objetivo, lista de materiais, passos numerados, um aviso de segurança e o que registrar no caderno.',
    quando: 'Em aulas de laboratório, oficina ou campo.',
    partes: [
      ['practice', { title: 'Medindo a altura com a sombra', objetivo: 'Descobrir a altura de um poste usando semelhança de triângulos.', tempo: '40 min', materiais: ['Fita métrica', 'Um cabo de vassoura', 'Caderno'], passos: ['Meça a sombra do cabo de vassoura', 'Meça a sombra do poste no mesmo horário', 'Monte a proporção e calcule'], entrega: 'Foto das medições e a conta feita.' }],
      ['alert', { tipo: 'atencao', content: 'Faça as duas medições no mesmo horário. A sombra muda rápido.' }],
      ['formula', { expressao: 'h = (H × s) / S', legenda: 'Semelhança de triângulos', variaveis: [{ simbolo: 'h', significado: 'altura do poste' }, { simbolo: 'H', significado: 'altura do cabo' }, { simbolo: 's', significado: 'sombra do poste' }, { simbolo: 'S', significado: 'sombra do cabo' }] }],
    ],
  },
  {
    id: 'mapa', nome: 'Mapa de ideias', tipo: 'material', icone: 'folderTree',
    desc: 'Um tema no centro, ramos com ideias e números que chamam atenção.',
    explica: 'Mostra a matéria inteira de uma vez, em forma de mapa. Bom para abrir ou fechar uma unidade e para quem aprende melhor vendo.',
    quando: 'No começo ou no fim de uma unidade.',
    partes: [
      ['mindmap', { centro: 'Revolução Industrial', ramos: [{ title: 'Causas', items: ['Carvão e ferro', 'Capital acumulado'] }, { title: 'Invenções', items: ['Máquina a vapor', 'Tear mecânico'] }, { title: 'Consequências', items: ['Êxodo rural', 'Movimento operário'] }] }],
      ['stats', { items: [{ valor: '1760', rotulo: 'começo, na Inglaterra' }, { valor: '16 h', rotulo: 'jornada comum nas fábricas' }, { valor: '3×', rotulo: 'crescimento de Londres em 50 anos' }] }],
      ['timeline', { items: [{ data: '1769', title: 'Máquina a vapor de Watt', desc: '' }, { data: '1830', title: 'Primeira ferrovia de passageiros', desc: '' }] }],
    ],
  },
  {
    id: 'biografia', nome: 'Personagem da história', tipo: 'material', icone: 'user',
    desc: 'Quem foi a pessoa, frase marcante, linha do tempo e por que importa.',
    explica: 'Apresenta uma pessoa importante para a matéria com foto, uma frase em destaque e os momentos principais da vida dela.',
    quando: 'Para dar rosto a uma descoberta ou período.',
    partes: [
      ['person', { nome: 'Ada Lovelace', papel: 'Matemática · 1815–1852', bio: 'Escreveu o primeiro algoritmo pensado para ser executado por uma máquina, a máquina analítica de Charles Babbage.' }],
      ['highlight', { content: 'A máquina analítica tece padrões algébricos assim como o tear tece flores e folhas.', author: 'Ada Lovelace' }],
      ['timeline', { items: [{ data: '1833', title: 'Conhece Charles Babbage', desc: '' }, { data: '1843', title: 'Publica as Notas, com o primeiro algoritmo', desc: '' }] }],
      disc('Por que Ada Lovelace é considerada a primeira programadora?', 0),
    ],
  },
  {
    id: 'saida', nome: 'Saída de campo', tipo: 'material', icone: 'pin',
    desc: 'Local no mapa, contagem regressiva e checklist do que levar.',
    explica: 'Tudo que a turma precisa para uma visita: onde é, quanto falta, o que levar e as regras do dia.',
    quando: 'Antes de uma visita, excursão ou evento.',
    partes: [
      ['countdown', { title: 'Falta para a visita' }],
      ['map', { local: 'Museu Catavento, São Paulo', zoom: 15, legenda: 'Museu Catavento · encontro na entrada principal' }],
      ['checklist', { items: [{ text: 'Autorização assinada' }, { text: 'Garrafa de água' }, { text: 'Caderno e lápis' }] }],
      ['faq', { items: [{ pergunta: 'Que horas saímos?', resposta: 'Às 7h30, em frente à escola.' }, { pergunta: 'Precisa levar dinheiro?', resposta: 'Não. O lanche está incluído.' }] }],
    ],
  },

  // Videoaula
  {
    id: 'videoaula', nome: 'Videoaula com checagem', tipo: 'material', formato: 'videoaula', icone: 'play',
    desc: 'Vídeo, resumo do que foi dito e três perguntas para conferir.',
    explica: 'O vídeo fica no topo. Logo abaixo, os pontos principais e perguntas de verdadeiro ou falso para o aluno ver se prestou atenção.',
    quando: 'Para aula gravada ou sala de aula invertida.',
    partes: [
      ['video', { url: '', title: 'Cole aqui o link do YouTube' }],
      ['summary', { title: 'Neste vídeo', items: ['O que é um algoritmo', 'Exemplos do dia a dia', 'Por que a ordem dos passos importa'] }],
      vf('Um algoritmo pode ter infinitos passos.', false, { pontos: 0 }),
      vf('Uma receita de bolo pode ser vista como um algoritmo.', true, { pontos: 0 }),
      ['spoiler', { pergunta: 'Pense em um algoritmo que você segue toda manhã.', resposta: 'Por exemplo: acordar, escovar os dentes, tomar café, pegar a mochila, sair.' }],
    ],
  },
  {
    id: 'invertida', nome: 'Sala de aula invertida', tipo: 'tarefa', formato: 'videoaula', icone: 'repeat',
    desc: 'Vídeo em casa e uma pergunta aberta para discutir na aula.',
    explica: 'O aluno assiste antes da aula e chega com uma dúvida ou opinião escrita. A aula vira conversa em vez de explicação.',
    quando: 'Quando você quer usar a aula para discutir.',
    partes: [
      ['alert', { tipo: 'info', content: 'Assista ao vídeo antes da aula e responda a pergunta. Vamos discutir as respostas juntos.' }],
      ['video', { url: '', title: 'Vídeo da semana' }],
      disc('O que mais chamou sua atenção no vídeo? Escreva uma dúvida que ficou.', 2),
    ],
  },

  // Tarefa
  {
    id: 'lista', nome: 'Lista de exercícios', tipo: 'tarefa', icone: 'edit',
    desc: 'Instruções e cinco questões misturando objetivas e discursivas.',
    explica: 'Uma lista clássica: as objetivas se corrigem sozinhas e as discursivas você corrige depois. A nota final soma tudo.',
    quando: 'Para fixar o conteúdo da semana.',
    partes: [
      ['text', { content: 'Leia com atenção e responda todas as questões. Mostre o raciocínio nas discursivas.' }],
      me('Quanto é 3/4 de 20?', ['12', '15', '16', '5'], 1),
      me('Qual fração é equivalente a 1/2?', ['2/3', '3/6', '4/6', '1/4'], 1),
      vf('2/5 é maior que 1/2.', false),
      disc('Explique, com suas palavras, como somar duas frações com denominadores diferentes.'),
      disc('Invente um problema do dia a dia que use frações e resolva.'),
    ],
  },
  {
    id: 'trabalho', nome: 'Trabalho em grupo', tipo: 'tarefa', icone: 'users',
    desc: 'Proposta, etapas com datas, checklist de entrega e critério de avaliação.',
    explica: 'Explica o que o grupo vai produzir, divide em etapas com prazo, lista o que precisa ter na entrega e mostra como vai ser avaliado.',
    quando: 'Para projetos de algumas semanas.',
    partes: [
      ['heading', { content: 'Proposta', level: 2 }],
      ['text', { content: 'Em grupos de até 4 pessoas, criem um podcast de 5 minutos explicando um tema da unidade.' }],
      ['timeline', { items: [{ data: 'Semana 1', title: 'Escolha do tema e roteiro', desc: '' }, { data: 'Semana 2', title: 'Gravação', desc: '' }, { data: 'Semana 3', title: 'Apresentação', desc: '' }] }],
      ['checklist', { items: [{ text: 'Arquivo de áudio (MP3)' }, { text: 'Roteiro em PDF' }, { text: 'Nome de todos do grupo' }] }],
      ['table', { rows: [['Critério', 'Pontos'], ['Conteúdo correto', '4'], ['Organização', '3'], ['Criatividade', '3']], hasHeader: true }],
      disc('Envie o link do podcast e o roteiro.', 10),
    ],
  },
  {
    id: 'redacao', nome: 'Redação', tipo: 'tarefa', icone: 'fileText',
    desc: 'Tema, textos de apoio, critérios e o espaço para escrever.',
    explica: 'O aluno lê o tema e os textos de apoio, vê os critérios de correção e escreve o texto no próprio site.',
    quando: 'Para produção de texto.',
    partes: [
      ['highlight', { content: 'Os desafios do uso consciente da internet entre os jovens' }],
      ['columns', { cols: [{ title: 'Texto 1', content: 'Segundo pesquisa recente, 9 em cada 10 jovens usam a internet todos os dias.' }, { title: 'Texto 2', content: 'O tempo de tela excessivo pode atrapalhar o sono e a concentração.' }] }],
      ['objectives', { title: 'Como vou corrigir', items: ['Respeita o tema', 'Tem introdução, desenvolvimento e conclusão', 'Usa argumentos com exemplos', 'Escreve com correção'] }],
      disc('Escreva um texto dissertativo de 20 a 30 linhas sobre o tema.', 10),
    ],
  },
  {
    id: 'codigo', nome: 'Exercício de programação', tipo: 'tarefa', icone: 'code',
    desc: 'Enunciado, exemplo de entrada e saída, dica e a resposta em código.',
    explica: 'Mostra o problema, um exemplo do que entra e do que sai, uma dica escondida e um espaço para o aluno escrever o código.',
    quando: 'Em aulas de programação.',
    partes: [
      ['text', { content: 'Escreva uma função que recebe uma lista de números e devolve a soma dos números pares.' }],
      ['columns', { cols: [{ title: 'Entrada', content: '`[1, 2, 3, 4, 6]`' }, { title: 'Saída', content: '`12`' }] }],
      ['spoiler', { pergunta: 'Travou?', resposta: 'Use o operador de resto: um número é par quando numero % 2 === 0.', rotulo: 'Ver dica' }],
      ['question', { enunciado: 'Escreva a função somaPares.', modo: 'programacao', pontos: 5, linguagem: 'javascript', codigoEsperado: '' }],
    ],
  },

  // Prova
  {
    id: 'prova', nome: 'Prova objetiva', tipo: 'prova', icone: 'checkSquare',
    desc: 'Questões de múltipla escolha e V ou F, embaralhadas, com nota automática.',
    explica: 'O aluno abre, tem um tempo para responder e recebe a nota sozinho. As questões e as alternativas aparecem em ordem diferente para cada um.',
    quando: 'Para avaliar muitos alunos sem corrigir à mão.',
    partes: [
      ['alert', { tipo: 'atencao', content: 'Você tem um tempo para terminar. Não feche a página durante a prova.' }],
      me('Qual destes é um número primo?', ['9', '15', '17', '21'], 2),
      me('Quanto é 2³?', ['6', '8', '9', '5'], 1),
      vf('Todo número par é divisível por 2.', true),
      vf('O número 1 é primo.', false),
      me('Qual é o MMC de 4 e 6?', ['10', '12', '24', '2'], 1),
    ],
  },
  {
    id: 'prova_mista', nome: 'Prova mista', tipo: 'prova', icone: 'layers',
    desc: 'Parte objetiva com nota automática e parte discursiva para você corrigir.',
    explica: 'As objetivas se corrigem sozinhas e as discursivas ficam esperando você. O aluno vê a nota completa quando você liberar.',
    quando: 'Para provas bimestrais.',
    partes: [
      ['heading', { content: 'Parte 1 · Objetivas', level: 2 }],
      me('A capital do Brasil é:', ['Rio de Janeiro', 'São Paulo', 'Brasília', 'Salvador'], 2),
      vf('O Brasil tem 26 estados e um Distrito Federal.', true),
      ['heading', { content: 'Parte 2 · Discursivas', level: 2 }],
      disc('Explique por que a capital foi transferida para o interior do país.', 3),
    ],
  },
  {
    id: 'diagnostica', nome: 'Avaliação diagnóstica', tipo: 'prova', icone: 'target',
    desc: 'Questões rápidas sem nota para saber o que a turma já sabe.',
    explica: 'Uma sondagem no começo do ano ou da unidade. Vale zero ponto, mas mostra no painel quem já domina cada assunto.',
    quando: 'No início de uma unidade.',
    partes: [
      ['text', { content: 'Esta atividade não vale nota. Responda com sinceridade, ela ajuda a planejar as próximas aulas.' }],
      me('Quanto é 25% de 80?', ['20', '25', '40', '8'], 0, { pontos: 0 }),
      vf('0,5 é o mesmo que 1/2.', true, { pontos: 0 }),
      me('Qual é maior?', ['0,3', '0,25', '0,29', '0,09'], 0, { pontos: 0 }),
    ],
  },

  // Ao vivo
  {
    id: 'quiz', nome: 'Quiz ao vivo', tipo: 'prova', formato: 'prova_ao_vivo', icone: 'zap',
    desc: 'Perguntas projetadas no telão e a turma responde pelo celular.',
    explica: 'Você mostra uma pergunta por vez na tela da sala. Cada aluno responde no celular, quem acerta mais rápido ganha mais pontos e o placar aparece no fim.',
    quando: 'Para começar ou fechar a aula com energia.',
    partes: [
      me('Qual planeta é o maior do Sistema Solar?', ['Terra', 'Júpiter', 'Saturno', 'Netuno'], 1),
      vf('A Lua tem luz própria.', false),
      me('Quantos planetas tem o Sistema Solar?', ['7', '8', '9', '10'], 1),
      vf('O Sol é uma estrela.', true),
    ],
  },
  {
    id: 'aula_vivo', nome: 'Aula ao vivo', tipo: 'material', formato: 'aula_ao_vivo', icone: 'video',
    desc: 'Videochamada marcada com pauta, material de apoio e combinados.',
    explica: 'Marca uma videochamada no próprio site. A turma recebe o aviso, vê a pauta antes e entra pela própria atividade na hora marcada.',
    quando: 'Para aula remota, plantão de dúvidas ou reunião.',
    partes: [
      ['objectives', { title: 'Pauta', items: ['Correção da lista', 'Dúvidas da semana', 'Explicação do próximo trabalho'] }],
      ['checklist', { items: [{ text: 'Entre 5 minutos antes' }, { text: 'Microfone desligado quando não estiver falando' }, { text: 'Use "levantar a mão" para falar' }] }],
      ['file', { url: '', label: 'Slides da aula', desc: 'PDF' }],
    ],
  },
]

/** Filtros da galeria de modelos. */
export const FILTROS_MODELO = [
  { id: 'todos', nome: 'Todos' },
  { id: 'material', nome: 'Material' },
  { id: 'tarefa', nome: 'Tarefa' },
  { id: 'prova', nome: 'Prova' },
  { id: 'video', nome: 'Vídeo e ao vivo' },
] as const
export type FiltroModelo = (typeof FILTROS_MODELO)[number]['id']
export function filtrarModelos(f: FiltroModelo) {
  if (f === 'todos') return MODELOS
  if (f === 'video') return MODELOS.filter((m) => m.formato && m.formato !== 'padrao')
  return MODELOS.filter((m) => m.tipo === f && (!m.formato || m.formato === 'padrao'))
}

export function blocosDoModelo(m: Modelo) {
  return m.partes.map(([tipo, dados]) => {
    const b = novoBloco(tipo)
    Object.assign(b.dados, JSON.parse(JSON.stringify(dados ?? {})))
    return b
  })
}
