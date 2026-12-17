<script setup lang="ts">
/** Configurações: conta (nome), aparência (tema) e sessão. Substitui a antiga página de perfil. */
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PaginaTopo from '@/components/app/PaginaTopo.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { useAuthStore, AuthError } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'
import { useUiStore, type ThemeMode } from '@/stores/ui'
import { useToast } from '@/composables/useToast'
import { arquivosApi } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiSwitch from '@/components/kit/UiSwitch.vue'
import { avisarNoAparelho, ligarAvisoNoAparelho, suportaAvisoNoAparelho } from '@/composables/avisos'
import './painel.css'

const auth = useAuthStore()
const turmas = useTurmasStore()
const ui = useUiStore()
const router = useRouter()
const toast = useToast()
onMounted(() => turmas.carregar())
const form = reactive({ name: auth.user?.name ?? '', bio: auth.user?.bio ?? '' })
const erro = ref('')
const salvando = ref(false)
const temas: { id: ThemeMode; label: string }[] = [{ id: 'dark', label: 'Escuro' }, { id: 'light', label: 'Claro' }, { id: 'system', label: 'Igual ao sistema' }]

async function salvar() {
  erro.value = form.name.trim() ? '' : 'Digite seu nome.'
  if (erro.value) return
  salvando.value = true
  try {
    await auth.updateProfile({ name: form.name.trim(), bio: form.bio.trim() })
    toast.show('Perfil atualizado.')
  } catch (e) {
    erro.value = e instanceof AuthError ? e.message : 'Não foi possível salvar.'
  } finally {
    salvando.value = false
  }
}

/* Foto e capa: o arquivo sobe como upload solto e o endereço vai para o perfil. */
const enviando = ref<'' | 'foto' | 'capa'>('')
async function trocar(campo: 'foto' | 'capa', e: Event) {
  const input = e.target as HTMLInputElement
  const arquivo = input.files?.[0]
  input.value = ''
  if (!arquivo) return
  if (!arquivo.type.startsWith('image/')) return toast.show('Escolha uma imagem (JPG, PNG ou WebP).', 'error')
  if (arquivo.size > 5 * 1024 * 1024) return toast.show('A imagem pode ter até 5 MB.', 'error')
  enviando.value = campo
  try {
    const up = await arquivosApi.enviar(arquivo)
    await auth.updateProfile({ [campo]: up.url ?? '' })
    toast.show(campo === 'foto' ? 'Foto atualizada.' : 'Capa atualizada.')
  } catch (err) {
    toast.show(errorMessage(err), 'error')
  } finally {
    enviando.value = ''
  }
}
async function remover(campo: 'foto' | 'capa') {
  await auth.updateProfile({ [campo]: '' })
  toast.show(campo === 'foto' ? 'Foto removida.' : 'Capa removida.')
}

/* Notificações */
const lembretes = computed({
  get: () => auth.user?.lembretes_email ?? true,
  set: async (v: boolean) => {
    try {
      await auth.updateProfile({ lembretes_email: v })
      toast.show(v ? 'Você vai receber lembretes de prazo por e-mail.' : 'Lembretes por e-mail desligados.')
    } catch (e) {
      toast.show(errorMessage(e), 'error')
    }
  },
})
const permissaoNegada = ref(suportaAvisoNoAparelho && Notification.permission === 'denied')
const noAparelho = computed({
  get: () => avisarNoAparelho.value,
  set: async (v: boolean) => {
    const ok = await ligarAvisoNoAparelho(v)
    permissaoNegada.value = suportaAvisoNoAparelho && Notification.permission === 'denied'
    if (v && !ok) toast.show('O navegador não deixou. Libere as notificações da Sala nas configurações do navegador.', 'error')
    else toast.show(ok ? 'Pronto: avisamos aqui quando houver atividade nova ou prazo chegando.' : 'Avisos neste aparelho desligados.')
  },
})

function sair() {
  auth.logout()
  turmas.limpar()
  router.push('/')
}
</script>

<template>
  <div class="painel conf">
    <PaginaTopo title="Configurações" text="Sua conta, a aparência da Sala e a sessão." />

    <section class="bloco perfil">
      <h2 class="visually-hidden">Perfil</h2>
      <div class="capa" :style="auth.user?.capa ? { backgroundImage: `url(${auth.user.capa})` } : undefined" :data-vazia="!auth.user?.capa || undefined">
        <div class="capa-acoes">
          <label class="capa-botao" :aria-busy="enviando === 'capa'">
            <input type="file" accept="image/*" class="visually-hidden" @change="trocar('capa', $event)" />
            <AppIcon name="image" /> {{ enviando === 'capa' ? 'Enviando…' : auth.user?.capa ? 'Trocar capa' : 'Adicionar capa' }}
          </label>
          <button v-if="auth.user?.capa" type="button" class="capa-botao" aria-label="Remover capa" @click="remover('capa')"><AppIcon name="trash" /></button>
        </div>
      </div>
      <div class="quem">
        <div class="foto-wrap">
          <UserAvatar :name="auth.displayName" :foto="auth.user?.foto" size="xl" />
          <label class="foto-botao" :aria-label="auth.user?.foto ? 'Trocar foto' : 'Adicionar foto'" :aria-busy="enviando === 'foto'">
            <input type="file" accept="image/*" class="visually-hidden" @change="trocar('foto', $event)" />
            <AppIcon name="camera" />
          </label>
        </div>
        <div class="quem-texto">
          <strong class="quem-nome">{{ auth.displayName }}</strong>
          <p class="muted">{{ auth.user?.email }}</p>
          <button v-if="auth.user?.foto" type="button" class="link-remover" @click="remover('foto')">Remover foto</button>
        </div>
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
        <div class="ui-field">
          <label class="ui-label" for="p-bio">Sobre você</label>
          <textarea id="p-bio" v-model="form.bio" class="ui-textarea" rows="2" maxlength="280" placeholder="Ex.: professor de lógica, gosto de café e de quadro branco." />
          <p class="ui-hint">{{ form.bio.length }}/280 · aparece na aba Pessoas das suas turmas.</p>
        </div>
        <div class="form-actions"><UiButton label="Salvar perfil" type="submit" variant="primary" :loading="salvando" /></div>
      </form>
    </section>

    <section class="bloco">
      <h2 class="bloco-titulo">Notificações</h2>
      <UiSwitch v-model="lembretes" label="Lembrete de prazo por e-mail" description="Um e-mail no dia anterior ao prazo das tarefas e provas que você ainda não entregou." />
      <UiSwitch v-if="suportaAvisoNoAparelho" v-model="noAparelho" label="Avisar neste aparelho" description="Notificação do sistema quando sair atividade nova ou um prazo estiver perto. Funciona melhor com a Sala instalada como app." />
      <p v-if="permissaoNegada" class="ui-hint">O navegador está bloqueando as notificações da Sala. Libere no cadeado ao lado do endereço.</p>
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
  .perfil { padding-block-start: 0; overflow: hidden; }
  .capa {
    position: relative; margin-inline: calc(var(--space-6) * -1); block-size: clamp(7rem, 22vw, 10rem);
    background: var(--color-surface-2) center / cover no-repeat; border-block-end: var(--line);
  }
  .capa[data-vazia] { background-image: repeating-linear-gradient(135deg, transparent 0 14px, color-mix(in srgb, var(--color-text) 5%, transparent) 14px 15px); }
  .capa-acoes { position: absolute; inset: auto var(--space-3) var(--space-3) auto; display: flex; gap: var(--space-2); }
  .capa-botao {
    display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.25rem; padding-inline: var(--space-3);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-bg); color: var(--color-text); font-size: var(--text-sm); font-weight: 600; cursor: pointer;
  }
  .capa-botao:has(:focus-visible), .foto-botao:has(:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  @media (hover: hover) { .capa-botao:hover { border-color: var(--color-accent); } }
  .quem { display: flex; align-items: flex-end; gap: var(--space-4); }
  .quem-texto { display: grid; gap: 2px; padding-block-end: var(--space-1); min-inline-size: 0; }
  .foto-wrap { position: relative; flex: none; margin-block-start: -3.75rem; padding: 4px; border-radius: var(--radius-full); background: var(--color-surface); }
  .foto-botao {
    position: absolute; inset: auto 0 0 auto; display: grid; place-items: center; inline-size: 2.1rem; aspect-ratio: 1;
    border: 3px solid var(--color-surface); border-radius: var(--radius-full); background: var(--color-accent); color: var(--color-on-accent); cursor: pointer;
  }
  .link-remover { justify-self: start; color: var(--color-text-muted); font-size: var(--text-sm); text-decoration: underline; }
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
