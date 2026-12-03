/**
 * Painel de controle do template.
 * Quase tudo que muda de um site para outro (nome, navegação, motion, títulos)
 * se decide aqui. Cores e fontes ficam em src/styles/tokens.css.
 */

export type TitleAlign = 'left' | 'center'
export type EyebrowStyle = 'line' | 'code' | 'plain'
export type HighlightStyle = 'accent' | 'serif' | 'outline'
export type RevealStyle = 'lines' | 'block' | 'fade'
export type PageTransition = 'fade' | 'curtain' | 'none'

export const site = {
  name: 'Sala',
  tagline: 'Sala de aula para quem quer ensinar de outro jeito',
  locale: 'pt-BR',

  /** Menu principal do site público (header e menu do celular). */
  nav: [
    { label: 'Como funciona', to: '/#como-funciona' },
    { label: 'Tipos de atividade', to: '/#atividades' },
    { label: 'Provas', to: '/#provas' },
  ],
  /** Rodapé: colunas de links. */
  footer: [
    { title: 'Sala', links: [{ label: 'Como funciona', to: '/#como-funciona' }, { label: 'Tipos de atividade', to: '/#atividades' }, { label: 'Provas', to: '/#provas' }] },
    { title: 'Conta', links: [{ label: 'Entrar', to: '/entrar' }, { label: 'Criar conta', to: '/cadastro' }, { label: 'Minhas turmas', to: '/turmas' }] },
  ],
  cta: { label: 'Criar conta', to: '/cadastro' },

  motion: {
    /**
     * gsap: reveals por linha (SplitText), cortinas, scroll suave. Portfólio.
     * css: só IntersectionObserver + keyframes, sem GSAP no caminho crítico. Urban Burger.
     */
    engine: 'gsap' as 'gsap' | 'css',
    /** Scroll suave com Lenis (só no engine gsap). */
    smoothScroll: true,
    /** Tela de abertura com contador. Aparece uma vez por sessão. */
    preloader: true,
    /** Troca de rota: fade (Urban Burger), curtain (cortina elíptica do portfólio) ou none. */
    pageTransition: 'curtain' as PageTransition,
    /** Reveal padrão dos títulos de seção. */
    titleReveal: 'lines' as RevealStyle,
    /** Barra de progresso de leitura no topo. */
    progressBar: true,
    /** Grão animado por cima da página. */
    grain: true,
  },

  heading: {
    /** Alinhamento padrão do SectionHeading. Cada seção pode sobrescrever com a prop align. */
    align: 'left' as TitleAlign,
    /** line: "── CARDÁPIO" (Urban). code: "// 01 — Sobre" (portfólio). plain: só o texto. */
    eyebrow: 'code' as EyebrowStyle,
    /** Como a palavra em destaque do título aparece: cor de acento (Urban), serifada itálica (portfólio) ou vazada. */
    highlight: 'serif' as HighlightStyle,
  },

  contact: {
    email: '',
  },
}

export type SiteConfig = typeof site
