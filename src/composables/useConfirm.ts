/**
 * Confirmação antes de ações destrutivas, com await:
 *   if (await confirm({ title: 'Excluir projeto?', text: '…', confirmLabel: 'Excluir', danger: true })) …
 * O <ConfirmHost> (montado no AppShell) desenha o modal.
 */
import { ref } from 'vue'

export interface ConfirmOptions { title: string; text?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean }
export const pending = ref<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)

export function useConfirm() {
  return (opts: ConfirmOptions) => new Promise<boolean>((resolve) => {
    pending.value?.resolve(false)
    pending.value = { ...opts, resolve }
  })
}
