/** Navegação da área logada. */
import type { IconName } from '@/components/kit/icons'

export interface AppNavItem { label: string; to: string; icon: IconName }

export const appNav: AppNavItem[] = [
  { label: 'Minhas turmas', to: '/turmas', icon: 'home' },
  { label: 'Meu perfil', to: '/perfil', icon: 'user' },
]
