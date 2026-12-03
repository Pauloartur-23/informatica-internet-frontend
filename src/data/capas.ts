/**
 * Fotos da galeria de capas das turmas e da página inicial.
 * Geradas para o projeto e hospedadas no Cloudinary; a URL já pede o tamanho e o formato certos (f_auto, q_auto).
 */
const CLOUD = 'https://res.cloudinary.com/dt3ihydch/image/upload'

/** Monta a URL com corte e largura. */
export function foto(id: string, largura = 1200, ratio?: string) {
  const corte = ratio ? `c_fill,ar_${ratio},g_auto,` : 'c_limit,'
  return `${CLOUD}/${corte}w_${largura},f_auto,q_auto/sala/${id}`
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
  hero: { src: foto('hero-caderno', 1400), width: 1536, height: 2048, alt: 'Mãos escrevendo num caderno pautado, com um notebook aceso ao lado.' },
  prova: { src: foto('prova-ampulheta', 1600), width: 2048, height: 1536, alt: 'Folha de prova virada para baixo ao lado de uma ampulheta.' },
}
