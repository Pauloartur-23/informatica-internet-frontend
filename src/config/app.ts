/** Navegação da área logada. */
import type { IconName } from '@/components/kit/icons'

export interface AppNavItem { label: string; to: string; icon: IconName }

/** Itens de cima da sidebar. "Minhas turmas" fica logo depois, como um grupo que abre. */
export const appNav: AppNavItem[] = [
  { label: 'Início', to: '/turmas', icon: 'home' },
  { label: 'Calendário', to: '/calendario', icon: 'calendar' },
  { label: 'A fazer', to: '/a-fazer', icon: 'checkSquare' },
  { label: 'Arquivos', to: '/arquivos', icon: 'folder' },
]

/** Itens presos no pé da sidebar. */
export const appNavFim: AppNavItem[] = [
  { label: 'Turmas arquivadas', to: '/turmas/arquivadas', icon: 'archive' },
  { label: 'Configurações', to: '/configuracoes', icon: 'settings' },
]
