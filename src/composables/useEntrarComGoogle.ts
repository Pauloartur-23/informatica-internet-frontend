/** Fluxo comum de "Continuar com o Google" nas telas de entrar e de cadastro. */
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AuthError, useAuthStore } from '@/stores/auth'
import { useToast } from './useToast'

export function useEntrarComGoogle() {
  const auth = useAuthStore()
  const route = useRoute()
  const router = useRouter()
  const toast = useToast()
  const carregando = ref(false)
  const erro = ref('')

  async function comCredencial(credencial: string) {
    erro.value = ''
    carregando.value = true
    try {
      const { usuario, novo } = await auth.loginGoogle(credencial)
      const nome = (usuario.name || '').split(' ')[0]
      toast.show(novo ? `Conta criada. Bem-vindo, ${nome}!` : `Bem-vindo de volta, ${nome}!`)
      const destino = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/turmas'
      router.push(destino)
    } catch (e) {
      erro.value = e instanceof AuthError ? e.message : 'Não deu para entrar com o Google. Tente de novo.'
    } finally {
      carregando.value = false
    }
  }
  const falhou = (m: string) => (erro.value = m)
  return { carregando, erro, comCredencial, falhou }
}
