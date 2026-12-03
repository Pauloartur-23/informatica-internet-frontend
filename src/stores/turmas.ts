/** Turmas do usuário: carregadas uma vez e compartilhadas entre a sidebar e as páginas. */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { turmasApi, type Turma, type TurmaInput } from '@/api/sala'
import { errorMessage } from '@/api/errors'

export const useTurmasStore = defineStore('turmas', () => {
  const lista = ref<Turma[]>([])
  const carregando = ref(false)
  const erro = ref('')
  const carregado = ref(false)

  const ensino = computed(() => lista.value.filter((t) => t.papel === 'professor'))
  const estudo = computed(() => lista.value.filter((t) => t.papel === 'aluno'))

  async function carregar(force = false) {
    if (carregado.value && !force) return
    carregando.value = true
    erro.value = ''
    try {
      lista.value = await turmasApi.listar()
      carregado.value = true
    } catch (e) {
      erro.value = errorMessage(e)
    } finally {
      carregando.value = false
    }
  }

  function substituir(turma: Turma) {
    const i = lista.value.findIndex((t) => t.id === turma.id)
    if (turma.arquivada) {
      if (i >= 0) lista.value.splice(i, 1)
    } else if (i >= 0) lista.value[i] = turma
    else lista.value.unshift(turma)
  }

  async function criar(dados: TurmaInput) {
    const turma = await turmasApi.criar(dados)
    substituir(turma)
    return turma
  }

  async function entrar(codigo: string) {
    const turma = await turmasApi.entrar(codigo)
    substituir(turma)
    return turma
  }

  async function atualizar(id: number, dados: TurmaInput) {
    const turma = await turmasApi.atualizar(id, dados)
    substituir(turma)
    return turma
  }

  function remover(id: number) {
    lista.value = lista.value.filter((t) => t.id !== id)
  }

  function limpar() {
    lista.value = []
    carregado.value = false
  }

  return { lista, carregando, erro, carregado, ensino, estudo, carregar, criar, entrar, atualizar, substituir, remover, limpar }
})
