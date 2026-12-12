/** Navegação da área logada. */
import type { IconName } from '@/components/kit/icons'

export interface AppNavItem { label: string; to: string; icon: IconName }

export const appNav: AppNavItem[] = [
  { label: 'Início', to: '/turmas', icon: 'home' },
  { label: 'Turmas', to: '/turmas/todas', icon: 'users' },
  { label: 'Calendário', to: '/calendario', icon: 'calendar' },
  { label: 'A fazer', to: '/a-fazer', icon: 'checkSquare' },
  { label: 'Arquivos', to: '/arquivos', icon: 'folder' },
]

export const appNavFim: AppNavItem[] = [
  { label: 'Turmas arquivadas', to: '/turmas/arquivadas', icon: 'archive' },
  { label: 'Configurações', to: '/configuracoes', icon: 'settings' },
]
