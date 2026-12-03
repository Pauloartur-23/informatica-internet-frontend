<script setup lang="ts">
/** Perfil: nome que aparece para as turmas e sair da conta. */
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '@/components/app/PageHeader.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { useAuthStore, AuthError } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'
import { useUiStore, type ThemeMode } from '@/stores/ui'
import { useToast } from '@/composables/useToast'

const auth = useAuthStore()
const turmas = useTurmasStore()
const ui = useUiStore()
const router = useRouter()
const toast = useToast()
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
  <div class="perfil">
    <PageHeader eyebrow="Conta" title="Meu perfil" description="Seu nome aparece para professores e colegas das suas turmas." />

    <section class="bloco">
      <div class="quem">
        <UserAvatar :name="auth.displayName" size="lg" />
        <div><strong>{{ auth.displayName }}</strong><p class="muted">{{ auth.user?.email }}</p></div>
      </div>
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
      <h2 class="bloco-titulo">Tema</h2>
      <div class="temas" role="radiogroup" aria-label="Tema">
        <label v-for="t in temas" :key="t.id" class="tema">
          <input v-model="ui.theme" type="radio" name="tema" :value="t.id" />
          {{ t.label }}
        </label>
      </div>
    </section>

    <div><UiButton label="Sair da conta" icon="logout" variant="ghost" @click="sair" /></div>
  </div>
</template>

<style scoped>
@layer components {
  .perfil { display: grid; gap: var(--space-6); max-inline-size: 40rem; }
  .bloco { display: grid; gap: var(--space-4); padding: var(--space-6); border: var(--line); border-radius: var(--radius-md); }
  .bloco-titulo { font-size: var(--text-lg); letter-spacing: -0.03em; }
  .quem { display: flex; align-items: center; gap: var(--space-4); }
  .form { display: grid; gap: var(--space-4); }
  .temas { display: flex; flex-wrap: wrap; gap: var(--space-4); }
  .tema { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.75rem; }
}
</style>
