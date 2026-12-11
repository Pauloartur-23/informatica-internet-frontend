/**
 * Fotos da galeria de capas das turmas e da página inicial.
 * Geradas para o projeto e hospedadas no Cloudinary; a URL já pede o tamanho e o formato certos (f_auto, q_auto).
 */
const CLOUD = 'https://res.cloudinary.com/dt3ihydch/image/upload'

/** Monta a URL com corte e largura. */
export function foto(id: string, largura = 1200, ratio?: string, efeito?: string) {
  const corte = ratio ? `c_fill,ar_${ratio},g_auto,` : 'c_limit,'
  const extra = efeito ? `${efeito}/` : ''
  return `${CLOUD}/${extra}${corte}w_${largura},f_auto,q_auto/sala/${id}`
}

export interface Capa { src: string; nome: string }

export const capas: Capa[] = [
  { src: foto('capa-codigo', 1200, '16:9'), nome: 'Código' },
  { src: foto('capa-quadro', 1200, '16:9'), nome: 'Quadro' },
  { src: foto('capa-livros', 1200, '16:9'), nome: 'Livros' },
  { src: foto('capa-laboratorio', 1200, '16:9'), nome: 'Laboratório' },
  { src: foto('capa-globo', 1200, '16:9'), nome: 'Globo' },
  { src: foto('capa-geometria', 1200, '16:9'), nome: 'Geometria' },
]

export const fotosHome = {
  hero: { src: foto('home-professor', 2400, undefined, 'e_vibrance:40'), width: 2400, height: 1792, alt: 'Professor de costas escrevendo diagramas num quadro escuro.' },
  professor: { src: foto('home-professor', 1400, '4:3'), alt: 'Professor de costas escrevendo diagramas num quadro escuro.' },
  aluno: { src: foto('home-aluno', 1400, '4:3'), alt: 'Estudante à noite no notebook, com o rosto iluminado pela tela.' },
  turma: { src: foto('home-turma', 2000, '16:9'), alt: 'Grupo de alunos em volta de uma mesa num laboratório, com notebooks abertos.' },
  prova: { src: foto('prova-ampulheta', 1600), width: 2048, height: 1536, alt: 'Folha de prova virada para baixo ao lado de uma ampulheta.' },
}
