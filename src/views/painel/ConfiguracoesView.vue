<script setup lang="ts">
/** Configurações: conta (nome), aparência (tema) e sessão. Substitui a antiga página de perfil. */
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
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
import { notificacoesApi } from '@/api/sala'
import './painel.css'

const props = withDefaults(defineProps<{ secao?: string }>(), { secao: 'perfil' })
const SECOES = [
  { id: 'perfil', label: 'Perfil', icon: 'user', texto: 'Foto, capa, nome e o que aparece para as turmas.' },
  { id: 'notificacoes', label: 'Notificações', icon: 'bell', texto: 'O que avisar, por e-mail e neste aparelho.' },
  { id: 'acessibilidade', label: 'Acessibilidade', icon: 'eye', texto: 'Tamanho do texto, contraste, movimento e foco.' },
  { id: 'calendario', label: 'Calendário', icon: 'calendar', texto: 'Seus prazos no Google Agenda ou em outro calendário.' },
  { id: 'aparencia', label: 'Aparência', icon: 'palette', texto: 'Tema claro, escuro ou igual ao sistema.' },
  { id: 'conta', label: 'Conta e segurança', icon: 'shield', texto: 'Senha e sessão.' },
] as const
const atual = computed(() => SECOES.find((x) => x.id === props.secao) ?? SECOES[0])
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

/* Tipos de notificação (desligar um tipo grava { tipo: false } no perfil) */
const TIPOS = [
  { id: 'atividade', label: 'Atividade nova', texto: 'Quando o professor publica material, tarefa ou prova.' },
  { id: 'aviso', label: 'Aviso no mural', texto: 'Recados novos nas suas turmas.' },
  { id: 'comentario', label: 'Comentários', texto: 'Respostas aos seus avisos e conversas com o professor.' },
  { id: 'correcao', label: 'Correção devolvida', texto: 'Quando sua entrega for corrigida.' },
  { id: 'aovivo', label: 'Ao vivo', texto: 'Quiz ou aula ao vivo começando.' },
  { id: 'mensagem', label: 'Mensagens do grupo', texto: 'Conversa da turma.' },
  { id: 'entrega', label: 'Entregas dos alunos', texto: 'Para quem dá aula: cada entrega recebida.' },
  { id: 'membro', label: 'Alguém entrou na turma', texto: 'Para quem dá aula.' },
] as const
const tipoLigado = (id: string) => (auth.user?.notificacoes_off ?? {})[id] !== false
async function alternarTipo(id: string, ligado: boolean) {
  const off = { ...(auth.user?.notificacoes_off ?? {}) }
  if (ligado) delete off[id]
  else off[id] = false
  try { await auth.updateProfile({ notificacoes_off: off }) } catch (e) { toast.show(errorMessage(e), 'error') }
}

/* Calendário: endereço .ics secreto para assinar */
const urlAgenda = ref('')
const pegandoAgenda = ref(false)
async function gerarAgenda(novo = false) {
  pegandoAgenda.value = true
  try { urlAgenda.value = (await notificacoesApi.agenda(novo)).url; if (novo) toast.show('Endereço trocado. O antigo parou de funcionar.') } catch (e) { toast.show(errorMessage(e), 'error') } finally { pegandoAgenda.value = false }
}
const linkGoogle = computed(() => urlAgenda.value ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(urlAgenda.value.replace(/^https?:/, 'webcal:'))}` : '')
async function copiarAgenda() {
  try { await navigator.clipboard.writeText(urlAgenda.value); toast.show('Endereço copiado.') } catch { toast.show('Não deu para copiar. Selecione e copie o texto.', 'error') }
}

const TAMANHOS = [
  { id: 'p', label: 'Menor', amostra: '0.95rem' }, { id: 'm', label: 'Padrão', amostra: '1.15rem' },
  { id: 'g', label: 'Maior', amostra: '1.35rem' }, { id: 'gg', label: 'Bem maior', amostra: '1.6rem' },
] as const
const DENSIDADES = [{ id: 'confortavel', label: 'Confortável', texto: 'Mais respiro' }, { id: 'compacta', label: 'Compacta', texto: 'Mais coisa por tela' }] as const
const enviandoSenha = ref(false)
async function trocarSenha() {
  if (!auth.user) return
  enviandoSenha.value = true
  try {
    await auth.pedirTrocaDeSenha(auth.user.email)
    toast.show('Link enviado. Confira seu e-mail.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    enviandoSenha.value = false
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
    <PaginaTopo title="Configurações" text="Sua conta, notificações, acessibilidade e aparência." />

    <div class="conf-grade">
    <nav class="conf-nav" aria-label="Seções das configurações">
      <RouterLink v-for="x in SECOES" :key="x.id" :to="`/configuracoes/${x.id}`" class="conf-link" :aria-current="atual.id === x.id ? 'page' : undefined">
        <AppIcon :name="x.icon" /><span>{{ x.label }}</span>
      </RouterLink>
    </nav>
    <div class="conf-conteudo">
    <header class="conf-cab"><h2 class="conf-titulo">{{ atual.label }}</h2><p class="muted">{{ atual.texto }}</p></header>

    <section v-if="atual.id === 'perfil'" class="bloco perfil">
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

    <section v-if="atual.id === 'notificacoes'" class="bloco">
      <h3 class="bloco-titulo">O que avisar</h3>
      <UiSwitch v-for="t in TIPOS" :key="t.id" :model-value="tipoLigado(t.id)" :label="t.label" :description="t.texto" @update:model-value="alternarTipo(t.id, $event)" />
    </section>
    <section v-if="atual.id === 'notificacoes'" class="bloco">
      <h3 class="bloco-titulo">Como avisar</h3>
      <UiSwitch v-model="lembretes" label="Lembrete de prazo por e-mail" description="Um e-mail no dia anterior ao prazo das tarefas e provas que você ainda não entregou." />
      <UiSwitch v-if="suportaAvisoNoAparelho" v-model="noAparelho" label="Avisar neste aparelho" description="Notificação do sistema quando sair atividade nova ou um prazo estiver perto. Funciona melhor com a Sala instalada como app." />
      <p v-if="permissaoNegada" class="ui-hint">O navegador está bloqueando as notificações da Sala. Libere no cadeado ao lado do endereço.</p>
    </section>

    <template v-if="atual.id === 'calendario'">
      <section class="bloco">
        <h3 class="bloco-titulo">Google Agenda</h3>
        <p class="muted">Seus prazos de tarefas e provas aparecem no seu Google Agenda, com lembrete um dia antes e uma hora antes. Atualiza sozinho quando o professor muda um prazo.</p>
        <div v-if="!urlAgenda"><UiButton label="Ligar ao Google Agenda" icon="calendar" variant="primary" :loading="pegandoAgenda" @click="gerarAgenda()" /></div>
        <template v-else>
          <ol class="passos-agenda">
            <li><span class="num">1</span><span>Clique em <strong>Abrir no Google Agenda</strong> e confirme “Adicionar”.</span></li>
            <li><span class="num">2</span><span>Pronto. No celular, o calendário “Sala · prazos” aparece no app Google Agenda.</span></li>
          </ol>
          <div class="agenda-acoes">
            <UiButton label="Abrir no Google Agenda" icon="calendar" variant="primary" :href="linkGoogle" target="_blank" rel="noopener" />
            <UiButton label="Copiar endereço" icon="copy" @click="copiarAgenda" />
          </div>
          <div class="ui-field">
            <label class="ui-label" for="url-agenda">Endereço para Outlook, Apple e outros</label>
            <input id="url-agenda" class="ui-input num" :value="urlAgenda" readonly @focus="($event.target as HTMLInputElement).select()" />
            <p class="ui-hint">Este endereço é só seu. Se alguém mais pegar, <button type="button" class="link-remover" @click="gerarAgenda(true)">troque o endereço</button>.</p>
          </div>
        </template>
      </section>
    </template>

    <template v-if="atual.id === 'acessibilidade'">
      <section class="bloco">
        <h3 class="bloco-titulo">Tamanho do texto</h3>
        <div class="tamanhos" role="radiogroup" aria-label="Tamanho do texto">
          <label v-for="t in TAMANHOS" :key="t.id" class="tamanho">
            <input v-model="ui.a11y.texto" type="radio" name="texto" :value="t.id" class="visually-hidden" />
            <span class="tamanho-aa" :style="{ fontSize: t.amostra }" aria-hidden="true">Aa</span>
            <span class="tamanho-nome">{{ t.label }}</span>
          </label>
        </div>
        <p class="ui-hint">Muda o texto e o espaço de toda a Sala, só neste aparelho.</p>
      </section>
      <section class="bloco">
        <h3 class="bloco-titulo">Leitura e foco</h3>
        <UiSwitch v-model="ui.a11y.contraste" label="Contraste alto" description="Textos secundários e linhas mais fortes." />
        <UiSwitch v-model="ui.a11y.espacamento" label="Mais espaço entre letras e linhas" description="Ajuda quem tem dislexia ou cansa a vista lendo." />
        <UiSwitch v-model="ui.a11y.sublinharLinks" label="Sublinhar links" description="Para saber o que é clicável sem depender da cor." />
        <UiSwitch v-model="ui.a11y.focoForte" label="Contorno de foco reforçado" description="Um contorno grosso e amarelo no item selecionado pelo Tab e no campo em que você está digitando." />
        <div v-if="ui.a11y.focoForte" class="foco-amostra">
          <span class="foco-exemplo">Assim fica o item selecionado</span>
          <span class="ui-hint">Aperte Tab em qualquer página para ir de item em item.</span>
        </div>
        <UiSwitch v-model="ui.a11y.semMovimento" label="Reduzir movimento" description="Tira animações e transições." />
      </section>
      <section class="bloco">
        <h3 class="bloco-titulo">Densidade</h3>
        <div class="tamanhos" role="radiogroup" aria-label="Densidade">
          <label v-for="d in DENSIDADES" :key="d.id" class="tamanho">
            <input v-model="ui.a11y.densidade" type="radio" name="densidade" :value="d.id" class="visually-hidden" />
            <span class="tamanho-nome">{{ d.label }}</span><span class="ui-hint">{{ d.texto }}</span>
          </label>
        </div>
        <div><UiButton label="Voltar ao padrão" icon="refresh" variant="ghost" @click="ui.restaurarAcessibilidade()" /></div>
      </section>
    </template>

    <section v-if="atual.id === 'aparencia'" class="bloco">
      <h3 class="bloco-titulo">Tema</h3>
      <p class="muted">Escolha o tema da área logada e do site.</p>
      <div class="temas" role="radiogroup" aria-label="Tema">
        <label v-for="t in temas" :key="t.id" class="tema" :data-tema="t.id">
          <input v-model="ui.theme" type="radio" name="tema" :value="t.id" class="visually-hidden" />
          <span class="tema-amostra" aria-hidden="true"><i /><i /><i /></span>
          <span class="tema-nome">{{ t.label }}</span>
        </label>
      </div>
    </section>

    <template v-if="atual.id === 'conta'">
      <section class="bloco">
        <h3 class="bloco-titulo">Senha</h3>
        <p class="muted">Mandamos um link para <strong>{{ auth.user?.email }}</strong> para você criar uma senha nova.</p>
        <div><UiButton label="Enviar link para trocar a senha" icon="key" :loading="enviandoSenha" @click="trocarSenha" /></div>
      </section>
      <section class="bloco">
        <h3 class="bloco-titulo">Sessão</h3>
        <p class="muted">Sair desconecta a sua conta deste navegador.</p>
        <div><UiButton label="Sair da conta" icon="logout" variant="danger" @click="sair" /></div>
      </section>
    </template>
    </div>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .conf { gap: var(--space-6); }
  .conf-grade { display: grid; gap: var(--space-6); }
  @media (width >= 60rem) { .conf-grade { grid-template-columns: 15rem minmax(0, 46rem); align-items: start; } }
  .conf-nav { display: flex; gap: var(--space-1); overflow-x: auto; scrollbar-width: none; }
  @media (width >= 60rem) { .conf-nav { position: sticky; inset-block-start: calc(var(--topbar-h) + var(--space-4)); flex-direction: column; } }
  .conf-link {
    display: flex; align-items: center; gap: var(--space-3); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm);
    color: var(--color-text-muted); font-weight: 600; font-size: var(--text-sm); text-decoration: none; white-space: nowrap;
  }
  @media (hover: hover) { .conf-link:hover { background: var(--color-surface); color: var(--color-text); } }
  .conf-link[aria-current="page"] { background: color-mix(in srgb, var(--color-accent) 14%, transparent); color: var(--color-accent-text); }
  .conf-conteudo { display: grid; gap: var(--space-4); min-inline-size: 0; }
  .conf-cab { display: grid; gap: var(--space-1); }
  .conf-titulo { font-size: var(--text-xl); letter-spacing: -0.03em; }
  .passos-agenda { display: grid; gap: var(--space-2); }
  .passos-agenda li { display: flex; gap: var(--space-3); align-items: baseline; }
  .passos-agenda .num { display: grid; place-items: center; flex: none; inline-size: 1.5rem; aspect-ratio: 1; border-radius: var(--radius-full); background: var(--color-surface-2); font-size: var(--text-xs); font-weight: 700; }
  .agenda-acoes { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .tamanhos { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: var(--space-2); }
  .tamanho { display: grid; justify-items: start; gap: var(--space-1); padding: var(--space-3); border: var(--line); border-radius: var(--radius-sm); cursor: pointer; }
  .tamanho:has(:checked) { border-color: var(--color-accent); box-shadow: 0 0 0 1px var(--color-accent); }
  .foco-amostra { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3) var(--space-6); padding: var(--space-2) 0 var(--space-2) var(--space-3); }
  .foco-exemplo {
    padding: var(--space-2) var(--space-4); border-radius: var(--radius-sm); background: var(--color-surface-2); font-size: var(--text-sm); font-weight: 600;
    outline: 3px solid oklch(86% 0.17 90); outline-offset: 3px; box-shadow: 0 0 0 7px oklch(20% 0.02 265 / 0.85);
  }
  .tamanho:has(:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .tamanho-aa { font-family: var(--font-display); font-weight: 700; line-height: 1; }
  .tamanho-nome { font-size: var(--text-sm); font-weight: 600; }
  .bloco { display: grid; gap: var(--space-4); padding: var(--space-6); border-radius: var(--radius-sm); background: var(--color-surface); }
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
