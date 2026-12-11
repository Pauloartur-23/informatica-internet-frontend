/**
 * Ilustrações desenhadas à mão (SVG, cores sólidas) usadas na home no lugar das fotos.
 * As fotos continuam em capas.ts; para voltar a elas, troque ESTILO_IMAGENS em content.ts para 'foto'.
 */
import salaTopo from '@/assets/desenhos/sala-topo.svg'
import prova from '@/assets/desenhos/prova.svg'
import turma from '@/assets/desenhos/turma.svg'

export const desenhosHome = {
  hero: { src: salaTopo, width: 1600, height: 1000, alt: 'Desenho de uma professora escrevendo código no quadro, com um aluno assistindo.' },
  prova: { src: prova, width: 800, height: 1000, alt: 'Desenho de uma folha de prova com um cadeado e uma ampulheta.' },
  turma: { src: turma, width: 2000, height: 1125, alt: 'Desenho de três alunos sorrindo em volta de uma mesa com notebooks.' },
}
