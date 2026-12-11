/**
 * Textos dos Termos de uso e da Política de privacidade, mostrados em /termos e /privacidade.
 * Atualizou algo importante? Mude ATUALIZADO_EM e suba VERSAO em composables/useCookies.ts
 * para o aviso de cookies aparecer de novo.
 */
export const ATUALIZADO_EM = '11 de dezembro de 2026'

export interface SecaoLegal { id: string; titulo: string; paragrafos: string[]; itens?: string[] }

export const termos: SecaoLegal[] = [
  {
    id: 'o-que-e',
    titulo: 'O que é a Sala',
    paragrafos: [
      'A Sala é um site para criar turmas, publicar aulas, tarefas e provas e acompanhar as entregas. Quem cria uma turma é o professor dela; quem entra pelo código é aluno.',
      'Ao criar uma conta, entrar com o Google ou usar o site, você concorda com estes Termos e com a Política de privacidade.',
    ],
  },
  {
    id: 'conta',
    titulo: 'Sua conta',
    paragrafos: ['A conta é pessoal. Você é responsável pelo que acontece nela.'],
    itens: [
      'Use seu nome de verdade e um e-mail que seja seu.',
      'Não passe a senha para ninguém. Se achar que alguém entrou na sua conta, troque a senha.',
      'Quem tem menos de 18 anos deve usar a Sala com o conhecimento dos pais ou da escola.',
    ],
  },
  {
    id: 'turmas',
    titulo: 'Turmas e conteúdo',
    paragrafos: [
      'O professor decide quem fica na turma, o que é publicado e quando as notas são liberadas. O que você publica continua sendo seu; você só nos autoriza a guardar e mostrar esse conteúdo para as pessoas da turma.',
      'Seu nome e seu e-mail aparecem para os professores e colegas das turmas em que você entrar.',
    ],
  },
  {
    id: 'regras',
    titulo: 'O que não pode',
    paragrafos: ['Podemos tirar conteúdo do ar ou desativar contas que façam qualquer uma destas coisas:'],
    itens: [
      'Publicar conteúdo ilegal, ofensivo, de ódio ou que exponha outras pessoas.',
      'Tentar ver respostas de provas, notas ou dados de outras pessoas sem permissão.',
      'Atacar, sobrecarregar ou tentar burlar a segurança do site.',
      'Usar a conta de outra pessoa ou se passar por alguém.',
    ],
  },
  {
    id: 'servico',
    titulo: 'Sobre o serviço',
    paragrafos: [
      'A Sala é gratuita e está em desenvolvimento. Fazemos o possível para que ela fique no ar e guarde tudo direito, mas pode haver falhas e paradas. Guarde uma cópia do que for importante.',
      'Estes Termos podem mudar. Quando a mudança for importante, avisamos no site antes de ela valer.',
    ],
  },
]

export const privacidade: SecaoLegal[] = [
  {
    id: 'dados',
    titulo: 'Quais dados guardamos',
    paragrafos: ['Só o que a Sala precisa para funcionar:'],
    itens: [
      'Nome, e-mail e senha (a senha é guardada embaralhada; ninguém consegue lê-la).',
      'Se você entrar com o Google: o nome e o e-mail que o Google nos envia. Não recebemos sua senha do Google.',
      'As turmas em que você está, o que você publica, suas entregas, respostas de prova e notas.',
      'A data em que você aceitou estes termos.',
    ],
  },
  {
    id: 'uso',
    titulo: 'Para que usamos',
    paragrafos: [
      'Para criar e proteger sua conta, mostrar suas turmas, entregar atividades, corrigir provas e enviar e-mails do próprio site, como a troca de senha.',
      'Não vendemos seus dados e não usamos seus dados para propaganda.',
    ],
  },
  {
    id: 'quem-ve',
    titulo: 'Quem vê o quê',
    paragrafos: [
      'Professores da turma veem nome, e-mail, entregas, respostas e notas dos alunos daquela turma. Alunos veem o nome dos colegas e dos professores. Fora da turma, ninguém vê nada disso.',
      'Os dados ficam em servidores e serviços de armazenamento contratados para hospedar o site, que só os usam para isso.',
    ],
  },
  {
    id: 'cookies',
    titulo: 'Cookies e armazenamento no navegador',
    paragrafos: ['Guardamos algumas informações no seu navegador:'],
    itens: [
      'Necessários: o acesso à sua conta (para você não precisar entrar toda hora), suas preferências e a sua escolha sobre cookies. Sem eles o site não funciona.',
      'Do Google: se você usar "Continuar com o Google", o próprio Google pode guardar cookies dele para fazer o login.',
      'Opcionais: medição de uso, para entender o que melhorar. Hoje a Sala não usa nenhum; se passar a usar, eles só funcionam se você clicar em "Aceitar todos".',
    ],
  },
  {
    id: 'direitos',
    titulo: 'Seus direitos',
    paragrafos: [
      'Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir para ver, corrigir ou apagar seus dados, e pode retirar o aceite dos cookies opcionais a qualquer momento pelo link "Cookies" no rodapé.',
      'O nome pode ser corrigido no seu perfil. Para os outros pedidos, fale com o responsável pelo site.',
    ],
  },
  {
    id: 'tempo',
    titulo: 'Por quanto tempo',
    paragrafos: [
      'Guardamos seus dados enquanto a conta existir. Se você pedir para apagar a conta, seus dados pessoais são apagados.',
    ],
  },
]
