<script setup lang="ts">
/** Ajustes da turma (só professores): dados, capa, cor, entrada pelo código, arquivar e apagar. */
import { inject, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import UiButton from '@/components/kit/UiButton.vue'
import UiSwitch from '@/components/kit/UiSwitch.vue'
import CorPicker from '@/components/turmas/CorPicker.vue'
import CapaPicker from '@/components/turmas/CapaPicker.vue'
import CodigoTicket from '@/components/turmas/CodigoTicket.vue'
import { turmasApi } from '@/api/sala'
import { ApiError, errorMessage } from '@/api/errors'
import { TURMA_KEY } from '@/composables/turma'
import { useConfirm } from '@/composables/useConfirm'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'

const { turma, atualizar } = inject(TURMA_KEY)!
const router = useRouter()
const auth = useAuthStore()
const turmas = useTurmasStore()
const confirm = useConfirm()
const toast = useToast()

const form = reactive({
  nome: turma.value.nome,
  materia: turma.value.materia,
  descricao: turma.value.descricao,
  cor: turma.value.cor,
  capa: turma.value.capa,
  aceita_novos: turma.value.aceita_novos,
})
const erros = ref<Record<string, string>>({})
const salvando = ref(false)

async function salvar() {
  erros.value = form.nome.trim() ? {} : { nome: 'Dê um nome para a turma.' }
  if (erros.value.nome) return
  salvando.value = true
  try {
    atualizar(await turmasApi.atualizar(turma.value.id, { ...form, nome: form.nome.trim() }))
    toast.show('Ajustes salvos.')
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.fields).length) erros.value = e.fields
    else toast.show(errorMessage(e), 'error')
  } finally {
    salvando.value = false
  }
}

async function novoCodigo() {
  if (!(await confirm({ title: 'Gerar outro código?', text: 'O código atual para de funcionar. Quem já está na turma continua.', confirmLabel: 'Gerar novo código' }))) return
  try {
    atualizar(await turmasApi.novoCodigo(turma.value.id))
    toast.show('Código novo gerado.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

async function arquivar() {
  const arquivar = !turma.value.arquivada
  if (arquivar && !(await confirm({ title: 'Arquivar turma?', text: 'Ela sai da lista de turmas de todo mundo, mas nada é apagado.', confirmLabel: 'Arquivar' }))) return
  try {
    const t = await turmasApi.atualizar(turma.value.id, { arquivada: arquivar })
    atualizar(t)
    toast.show(arquivar ? 'Turma arquivada.' : 'Turma de volta à lista.')
    if (arquivar) router.push('/turmas')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}

async function apagar() {
  if (!(await confirm({ title: `Apagar ${turma.value.nome}?`, text: 'Apaga a turma, as atividades e todas as entregas dos alunos. Não dá para desfazer.', confirmLabel: 'Apagar para sempre', danger: true }))) return
  try {
    await turmasApi.apagar(turma.value.id)
    turmas.remover(turma.value.id)
    toast.show('Turma apagada.', 'info')
    router.push('/turmas')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
</script>

<template>
  <div class="ajustes">
    <form class="bloco" novalidate @submit.prevent="salvar">
      <h2 class="bloco-titulo">Dados da turma</h2>
      <div class="form-grid">
        <div class="ui-field span-all">
          <label class="ui-label" for="a-nome">Nome</label>
          <input id="a-nome" v-model="form.nome" class="ui-input" maxlength="120" :aria-invalid="!!erros.nome" aria-describedby="a-nome-err" />
          <p v-if="erros.nome" id="a-nome-err" class="ui-error" role="alert">{{ erros.nome }}</p>
        </div>
        <div class="ui-field">
          <label class="ui-label" for="a-materia">Matéria</label>
          <input id="a-materia" v-model="form.materia" class="ui-input" maxlength="120" />
        </div>
        <div class="ui-field span-all">
          <label class="ui-label" for="a-desc">Descrição</label>
          <textarea id="a-desc" v-model="form.descricao" class="ui-textarea" rows="3" />
        </div>
      </div>
      <CorPicker v-model="form.cor" />
      <CapaPicker v-model="form.capa" :turma="{ ...turma, cor: form.cor, nome: form.nome || turma.nome }" />
      <UiSwitch v-model="form.aceita_novos" label="Aceitar novos alunos pelo código" description="Desligue quando a turma estiver completa." />
      <div class="form-actions">
        <UiButton label="Salvar ajustes" type="submit" variant="primary" :loading="salvando" />
      </div>
    </form>

    <section class="bloco">
      <h2 class="bloco-titulo">Código de entrada</h2>
      <CodigoTicket :codigo="turma.codigo" :nome="turma.nome" />
      <div><UiButton label="Gerar outro código" icon="refresh" @click="novoCodigo" /></div>
    </section>

    <section class="bloco perigo">
      <h2 class="bloco-titulo">Zona de cuidado</h2>
      <div class="linha">
        <p><strong>{{ turma.arquivada ? 'Desarquivar' : 'Arquivar' }} a turma</strong><br /><span class="muted">Tira a turma da lista sem apagar nada.</span></p>
        <UiButton :label="turma.arquivada ? 'Desarquivar' : 'Arquivar'" icon="archive" @click="arquivar" />
      </div>
      <div v-if="turma.dono === auth.user?.id" class="linha">
        <p><strong>Apagar a turma</strong><br /><span class="muted">Apaga atividades e entregas de todos os alunos.</span></p>
        <UiButton label="Apagar turma" variant="danger" icon="trash" @click="apagar" />
      </div>
    </section>
  </div>
</template>

<style scoped>
@layer components {
  .ajustes { display: grid; gap: var(--space-8); max-inline-size: 48rem; }
  .bloco { display: grid; gap: var(--space-4); padding: var(--space-6); background: var(--color-surface); border-radius: var(--radius-md); }
  .bloco-titulo { font-size: var(--text-lg); letter-spacing: -0.03em; }
  .perigo { border-color: color-mix(in oklch, var(--color-danger) 40%, transparent); }
  .linha { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); padding-block: var(--space-3); border-block-start: var(--line); }
  .linha p { font-size: var(--text-sm); }
}
</style>
