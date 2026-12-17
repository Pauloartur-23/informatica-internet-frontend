<script setup lang="ts">
/** Convidar pessoas já cadastradas no site por e-mail. Quem não tem conta aparece separado no resultado. */
import { computed, ref, watch } from 'vue'
import UiModal from '@/components/kit/UiModal.vue'
import UiButton from '@/components/kit/UiButton.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { convitesApi, type ResultadoConvite } from '@/api/sala'
import { errorMessage } from '@/api/errors'

const props = defineProps<{ turmaId: number; turmaNome: string; codigo: string }>()
const aberto = defineModel<boolean>({ default: false })

const texto = ref('')
const enviando = ref(false)
const erro = ref('')
const resultado = ref<ResultadoConvite | null>(null)

watch(aberto, (v) => {
  if (v) {
    texto.value = ''
    erro.value = ''
    resultado.value = null
  }
})

const emails = computed(() => [...new Set(texto.value.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))])
const invalidos = computed(() => texto.value.split(/[\s,;]+/).map((e) => e.trim()).filter((e) => e && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))

async function enviar() {
  if (!emails.value.length) return
  enviando.value = true
  erro.value = ''
  try {
    resultado.value = await convitesApi.enviar(props.turmaId, emails.value)
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <UiModal v-model="aberto" title="Convidar por e-mail" :description="`Para ${turmaNome}`" size="md">
    <div v-if="!resultado" class="cv">
      <label class="ui-field">
        <span class="ui-label">E-mails</span>
        <textarea v-model="texto" class="ui-textarea" rows="4" placeholder="ana@escola.com, joao@escola.com" />
        <span class="cv-dica">Separe por vírgula, espaço ou uma linha para cada. Até 50 de uma vez.</span>
      </label>
      <p v-if="emails.length" class="cv-conta">{{ emails.length }} {{ emails.length === 1 ? 'e-mail pronto' : 'e-mails prontos' }} para convidar</p>
      <p v-if="invalidos.length" class="cv-erro">Não parecem e-mails: {{ invalidos.join(', ') }}</p>
      <p class="cv-nota"><AppIcon name="info" /> Só quem já tem conta na Sala recebe o convite, no sino e no e-mail. Para os outros, mande o código da turma: <strong>{{ codigo }}</strong></p>
      <p v-if="erro" class="cv-erro" role="alert">{{ erro }}</p>
    </div>

    <div v-else class="cv">
      <section v-if="resultado.enviados.length" class="cv-grupo" data-tom="ok">
        <p class="cv-tit"><AppIcon name="checkCircle" /> Convite enviado · {{ resultado.enviados.length }}</p>
        <ul role="list"><li v-for="e in resultado.enviados" :key="e">{{ e }}</li></ul>
      </section>
      <section v-if="resultado.ja_na_turma.length" class="cv-grupo">
        <p class="cv-tit"><AppIcon name="users" /> Já estão na turma · {{ resultado.ja_na_turma.length }}</p>
        <ul role="list"><li v-for="e in resultado.ja_na_turma" :key="e">{{ e }}</li></ul>
      </section>
      <section v-if="resultado.nao_cadastrados.length" class="cv-grupo" data-tom="aviso">
        <p class="cv-tit"><AppIcon name="alert" /> Sem conta na Sala · {{ resultado.nao_cadastrados.length }}</p>
        <ul role="list"><li v-for="e in resultado.nao_cadastrados" :key="e">{{ e }}</li></ul>
        <p class="cv-dica">Peça para criarem a conta e entrarem com o código {{ codigo }}.</p>
      </section>
    </div>

    <template #footer>
      <template v-if="!resultado">
        <UiButton label="Cancelar" variant="ghost" @click="aberto = false" />
        <UiButton :label="emails.length > 1 ? `Convidar ${emails.length} pessoas` : 'Convidar'" icon="send" variant="primary" :disabled="!emails.length" :loading="enviando" @click="enviar" />
      </template>
      <template v-else>
        <UiButton label="Convidar mais" variant="ghost" @click="resultado = null; texto = ''" />
        <UiButton label="Pronto" variant="primary" @click="aberto = false" />
      </template>
    </template>
  </UiModal>
</template>

<style scoped>
@layer components {
  .cv { display: grid; gap: var(--space-4); }
  .cv-dica { color: var(--color-text-muted); font-size: var(--text-xs); }
  .cv-conta { margin: 0; color: var(--color-accent-text); font: 600 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.06em; }
  .cv-erro { margin: 0; color: var(--color-danger); font-size: var(--text-sm); }
  .cv-nota { display: flex; gap: var(--space-2); align-items: flex-start; margin: 0; padding: var(--space-3); border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-text-muted); font-size: var(--text-sm); }
  .cv-nota :deep(svg) { flex: none; margin-block-start: 2px; }
  .cv-nota strong { white-space: nowrap; color: var(--color-text); font-family: var(--font-mono); }
  .cv-grupo { display: grid; gap: var(--space-2); padding: var(--space-3) var(--space-4); border: var(--line); border-radius: var(--radius-sm); }
  .cv-grupo[data-tom="ok"] { border-inline-start: 3px solid var(--color-accent); }
  .cv-grupo[data-tom="aviso"] { border-inline-start: 3px solid var(--color-warning, var(--color-danger)); }
  .cv-tit { display: flex; align-items: center; gap: var(--space-2); margin: 0; font-weight: 650; }
  .cv-grupo ul { display: grid; gap: 2px; margin: 0; padding: 0; color: var(--color-text-muted); font: 400 var(--text-sm) / 1.4 var(--font-mono); }
}
</style>
