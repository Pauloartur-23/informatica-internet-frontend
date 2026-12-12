<script setup lang="ts">
/** Configurações: conta (nome), aparência (tema) e sessão. Substitui a antiga página de perfil. */
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { useAuthStore, AuthError } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'
import { useUiStore, type ThemeMode } from '@/stores/ui'
import { useToast } from '@/composables/useToast'
import './painel.css'

const auth = useAuthStore()
const turmas = useTurmasStore()
const ui = useUiStore()
const router = useRouter()
const toast = useToast()
onMounted(() => turmas.carregar())
const form = reactive({ name: auth.user?.name ?? '' })
const erro = ref('')
const salvando = ref(false)
const temas: { id: ThemeMode; label: string }[] = [{ id: 'dark', label: 'Escuro' }, { id: 'light', label: 'Claro' }, { id: 'system', label: 'Igual ao sistema' }]

async function salvar() {
  erro.value = form.name.trim() ? '' : 'Digite seu nome.'
  if (erro.value) return
  salvando.value = true
  try {
    await auth.updateProfile({ name: form.name.trim() })
    toast.show('Nome atualizado.')
  } catch (e) {
    erro.value = e instanceof AuthError ? e.message : 'Não foi possível salvar.'
  } finally {
    salvando.value = false
  }
}

function sair() {
  auth.logout()
  turmas.limpar()
  router.push('/')
}
</script>

<template>
  <div class="painel conf">
    <PaginaTopo title="Configurações" text="Sua conta, a aparência da Sala e a sessão." />

    <section class="bloco">
      <h2 class="bloco-titulo">Conta</h2>
      <div class="quem">
        <UserAvatar :name="auth.displayName" size="lg" />
        <div><strong class="quem-nome">{{ auth.displayName }}</strong><p class="muted">{{ auth.user?.email }}</p></div>
      </div>
      <dl class="numeros">
        <div><dt class="label muted">Dou aula</dt><dd class="num">{{ turmas.ensino.length }}</dd></div>
        <div><dt class="label muted">Estudo</dt><dd class="num">{{ turmas.estudo.length }}</dd></div>
      </dl>
      <form class="form" novalidate @submit.prevent="salvar">
        <div class="ui-field">
          <label class="ui-label" for="p-nome">Nome</label>
          <input id="p-nome" v-model="form.name" class="ui-input" autocomplete="name" :aria-invalid="!!erro" aria-describedby="p-nome-err" />
          <p v-if="erro" id="p-nome-err" class="ui-error" role="alert">{{ erro }}</p>
        </div>
        <div class="form-actions"><UiButton label="Salvar" type="submit" variant="primary" :loading="salvando" /></div>
      </form>
    </section>

    <section class="bloco">
      <h2 class="bloco-titulo">Aparência</h2>
      <p class="muted">Escolha o tema da área logada e do site.</p>
      <div class="temas" role="radiogroup" aria-label="Tema">
        <label v-for="t in temas" :key="t.id" class="tema" :data-tema="t.id">
          <input v-model="ui.theme" type="radio" name="tema" :value="t.id" class="visually-hidden" />
          <span class="tema-amostra" aria-hidden="true"><i /><i /><i /></span>
          <span class="tema-nome">{{ t.label }}</span>
        </label>
      </div>
    </section>

    <section class="bloco">
      <h2 class="bloco-titulo">Sessão</h2>
      <p class="muted">Sair desconecta a sua conta deste navegador.</p>
      <div><UiButton label="Sair da conta" icon="logout" variant="danger" @click="sair" /></div>
    </section>
  </div>
</template>

<style scoped>
@layer components {
  .conf { max-inline-size: 46rem; gap: var(--space-6); }
  .bloco { display: grid; gap: var(--space-4); padding: var(--space-6); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .bloco-titulo { font-size: var(--text-lg); letter-spacing: -0.03em; }
  .quem { display: flex; align-items: center; gap: var(--space-4); }
  .form { display: grid; gap: var(--space-4); }
  .quem-nome { font-size: var(--text-lg); letter-spacing: -0.02em; }
  .numeros { display: flex; gap: var(--space-2); }
  .numeros div { flex: 1; display: grid; gap: var(--space-1); padding: var(--space-3) var(--space-4); border-radius: var(--radius-sm); background: var(--color-surface-2); }
  .numeros dd { font: 700 var(--text-xl) / 1 var(--font-display); }
  .temas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-3); }
  .tema { display: grid; gap: var(--space-2); padding: var(--space-2); border: var(--line); border-radius: var(--radius-sm); cursor: pointer; transition: border-color var(--dur-fast) var(--ease-ui); }
  .tema:has(:checked) { border-color: var(--color-accent); box-shadow: 0 0 0 1px var(--color-accent); }
  .tema:has(:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .tema-nome { padding-inline: var(--space-1); font-size: var(--text-sm); font-weight: 600; }
  .tema-amostra { display: grid; align-content: start; gap: 5px; block-size: 4.2rem; padding: 0.7rem; border-radius: var(--radius-sm); background: #141414; }
  .tema-amostra i { display: block; block-size: 5px; border-radius: 3px; background: #555; }
  .tema-amostra i:nth-child(1) { inline-size: 45%; background: #6aa8ff; }
  .tema-amostra i:nth-child(3) { inline-size: 70%; }
  .tema[data-tema="light"] .tema-amostra { background: #f3f1ec; }
  .tema[data-tema="light"] .tema-amostra i { background: #c9c5bc; }
  .tema[data-tema="light"] .tema-amostra i:nth-child(1) { background: #2f6fd6; }
  .tema[data-tema="system"] .tema-amostra { background: linear-gradient(135deg, #141414 50%, #f3f1ec 50%); }
  .tema[data-tema="system"] .tema-amostra i { background: #8a8780; }
  .tema[data-tema="system"] .tema-amostra i:nth-child(1) { background: #6aa8ff; }
}
</style>
