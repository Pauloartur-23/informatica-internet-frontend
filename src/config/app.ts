/** Navegação da área logada. */
import type { IconName } from '@/components/kit/icons'

export interface AppNavItem { label: string; to: string; icon: IconName; soProfessor?: boolean }

/** Itens de cima da sidebar. "Minhas turmas" fica logo depois, como um grupo que abre. */
export const appNav: AppNavItem[] = [
  { label: 'Início', to: '/turmas', icon: 'home' },
  { label: 'Calendário', to: '/calendario', icon: 'calendar' },
  { label: 'A fazer', to: '/a-fazer', icon: 'checkSquare' },
  { label: 'Boletim', to: '/boletim', icon: 'award' },
  { label: 'Banco de questões', to: '/banco', icon: 'database', soProfessor: true },
  { label: 'Arquivos', to: '/arquivos', icon: 'folder' },
]

/** Itens presos no pé da sidebar (logo abaixo do botão Nova turma). */
export const appNavFim: AppNavItem[] = [
  { label: 'Configurações', to: '/configuracoes', icon: 'settings' },
]

/** Turmas arquivadas ficam no fim da lista de "Minhas turmas". */
export const linkArquivadas: AppNavItem = { label: 'Turmas arquivadas', to: '/turmas/arquivadas', icon: 'archive' }
