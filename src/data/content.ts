/** Textos da página inicial. */
import { fotosHome } from './capas'

export const home = {
  hero: {
    status: 'Turma nova em um minuto',
    title: 'A sala de aula',
    highlight: 'do seu jeito.',
    lead: 'Crie a turma, passe o código e lance aulas, tarefas e provas que vão muito além de um PDF anexado.',
    primary: { label: 'Criar minha turma', to: '/cadastro' },
    secondary: { label: 'Tenho um código', to: '/turmas?entrar=1' },
    perks: ['Grátis para professores e alunos', 'Gabarito guardado no servidor', 'Funciona no celular'],
    image: fotosHome.hero.src,
    imageAlt: fotosHome.hero.alt,
  },
  marquee: ['Turmas por código', 'Provas com tempo', 'Correção na hora', 'Código e terminal', 'Vídeo e galeria', 'Mural da turma'],
  steps: [
    { title: 'Crie a turma', text: 'Dê um nome, escolha a cor e a capa. Você vira o professor e ganha um código como K7Q-2MX.' },
    { title: 'Passe o código', text: 'Os alunos criam a conta e entram com o código ou pelo link de convite. Sem e-mail de convite, sem planilha.' },
    { title: 'Lance e acompanhe', text: 'Publique material, tarefa ou prova. Veja quem entregou, corrija e devolva com nota e comentário.' },
  ],
  tipos: [
    {
      n: '01',
      nome: 'Material',
      titulo: 'Aula montada em blocos',
      texto: 'Texto, título, código com destaque, terminal, imagem, galeria, vídeo, tabela, passo a passo, avisos e acordeão. A aula fica legível no celular, sem baixar nada.',
    },
    {
      n: '02',
      nome: 'Tarefa',
      titulo: 'Entrega com texto, link ou questões',
      texto: 'O aluno responde dentro da própria atividade e o rascunho fica salvo sozinho. Você corrige, dá nota e escreve um comentário.',
    },
    {
      n: '03',
      nome: 'Prova',
      titulo: 'Prova que não vaza a resposta',
      texto: 'Tempo limite, horário para abrir e fechar, tentativas e questões embaralhadas. As objetivas são corrigidas na hora.',
    },
  ],
  prova: {
    pontos: [
      { titulo: 'O gabarito não sai do servidor', texto: 'A resposta certa nunca chega ao navegador do aluno, nem escondida no código da página.' },
      { titulo: 'Questões só depois de começar', texto: 'Antes de clicar em começar, o aluno vê só as regras. O relógio corre a partir daí.' },
      { titulo: 'Você decide quando mostrar a nota', texto: 'Logo após enviar, depois do prazo ou só quando você liberar.' },
      { titulo: 'Tempo acabou, prova enviada', texto: 'O que já estava respondido é salvo e enviado sozinho quando o tempo termina.' },
    ],
    foto: fotosHome.prova,
  },
}
