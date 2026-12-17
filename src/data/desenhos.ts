/**
 * Ilustrações desenhadas à mão (SVG, cores sólidas) usadas na home no lugar das fotos.
 * As fotos continuam em capas.ts; para voltar a elas, troque ESTILO_IMAGENS em content.ts para 'foto'.
 */
import salaTopo from '@/assets/desenhos/sala-topo.svg'
import prova from '@/assets/desenhos/prova.svg'
import turma from '@/assets/desenhos/turma.svg'
import ilHero from '@/assets/ilustracoes/hero.webp'
import ilProva from '@/assets/ilustracoes/prova.webp'
import ilTurma from '@/assets/ilustracoes/turma.webp'
import ilBoasVindas from '@/assets/ilustracoes/boas-vindas.webp'
import ilAuthEntrar from '@/assets/ilustracoes/auth-entrar.webp'
import ilAuthCadastro from '@/assets/ilustracoes/auth-cadastro.webp'

export const desenhosHome = {
  hero: { src: salaTopo, width: 1600, height: 1000, alt: 'Desenho de uma professora escrevendo código no quadro, com um aluno assistindo.' },
  prova: { src: prova, width: 800, height: 1000, alt: 'Desenho de uma folha de prova com um cadeado e uma ampulheta.' },
  turma: { src: turma, width: 2000, height: 1125, alt: 'Desenho de três alunos sorrindo em volta de uma mesa com notebooks.' },
}


/** Ilustrações com fundo transparente, geradas no ChatGPT a partir da referência do usuário. */
export const ilustracoesHome = {
  hero: { src: ilHero, width: 1536, height: 1024, alt: 'Ilustração de uma professora apontando para uma tela com código enquanto dois alunos estudam sentados em livros gigantes.' },
  prova: { src: ilProva, width: 1122, height: 1402, alt: 'Ilustração de um aluno fazendo prova no notebook, sentado num celular gigante, com cadeado e ampulheta.' },
  duvida: undefined as { src: string; width: number; height: number; alt: string } | undefined,
  turma: { src: ilTurma, width: 1672, height: 664, alt: 'Ilustração de três alunos estudando juntos numa mesa redonda, um deles levantando a mão.' },
}

/** Banner "Bem-vindo(a) à Sala" da área logada: aluno de moletom azul acenando na porta da sala. */
export const ilustracaoBoasVindas = { src: ilBoasVindas, width: 775, height: 675, alt: 'Ilustração de um aluno de moletom azul acenando na porta da sala de aula.' }

/**
 * Desenhos das telas de acesso (chave = meta.authVisual.foto da rota).
 * Enquanto os desenhos próprios de "entrar" e "criar conta" não chegam, usam os da home.
 */
export const ilustracoesAuth: Record<string, { src: string; width: number; height: number }> = {
  'auth-entrar': { src: ilAuthEntrar, width: 1120, height: 1400 },
  'auth-cadastro': { src: ilAuthCadastro, width: 1120, height: 1400 },
}
