// Estado de uma chamada assíncrona para a tela: dados, carregando, erro e "tentar de novo".
import { ref, shallowRef, type Ref } from 'vue'
import { errorMessage } from './errors'

export function useAsync<T>(fn: () => Promise<T>, opts: { immediate?: boolean; initial?: T } = {}) {
  const data = shallowRef(opts.initial) as Ref<T | undefined>
  const error = ref('')
  const loading = ref(false)
  let seq = 0

  async function run() {
    const id = ++seq
    loading.value = true
    error.value = ''
    try {
      const value = await fn()
      if (id === seq) data.value = value
      return value
    } catch (e) {
      if (id === seq) error.value = errorMessage(e)
      return undefined
    } finally {
      if (id === seq) loading.value = false
    }
  }

  if (opts.immediate !== false) run()
  return { data, error, loading, run }
}

/** Simula a latência de rede no modo mock. */
export const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms))
