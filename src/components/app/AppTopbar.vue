<script setup lang="ts">
/** Barra do topo da área logada, na largura toda: menu, marca, trilha, notificações, apps, tema e conta. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiDropdown, { type MenuItem } from '@/components/kit/UiDropdown.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useTurmasStore } from '@/stores/turmas'
import { useUiStore } from '@/stores/ui'
import { useToast } from '@/composables/useToast'
import { site } from '@/config/site'
import { appNav, appNavFim, linkArquivadas } from '@/config/app'
import { useAvisos, type Notificacao } from '@/composables/avisos'
import { siglaTurma, tipoLabel, turmaHue } from '@/composables/turma'

defineProps<{ collapsed: boolean }>()
const emit = defineEmits<{ menu: []; collapse: [] }>()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const turmas = useTurmasStore()
const ui = useUiStore()
const toast = useToast()

const crumbs = computed(() => {
  const out: { label: string; to?: string }[] = [{ label: 'Início', to: '/turmas' }]
  const id = route.params.id ? Number(route.params.id) : null
  const turma = id ? turmas.lista.find((t) => t.id === id) : null
  if (turma) out.push({ label: turma.nome, to: `/turmas/${turma.id}` })
  const title = route.meta.title
  if (title && title !== 'Minhas turmas' && title !== 'Mural') out.push({ label: title })
  return out
})

const dark = computed(() => ui.theme !== 'light')
const account = computed<MenuItem[]>(() => [
  { label: 'Configurações', icon: 'settings', to: '/configuracoes' },
  { label: 'Página inicial do site', icon: 'globe', to: '/', separator: true },
  { label: 'Sair', icon: 'logout', danger: true, action: logout },
])
/* Notificações: prazos da semana e atividades novas, com contador do que não foi lido */
const avisos = useAvisos()
const avisosAbertos = ref(false)
const filtroAvisos = ref<'todas' | 'nao-lidas'>('todas')
const sino = ref<HTMLElement | null>(null)
const contador = computed(() => (avisos.naoLidas.value.length > 9 ? '9+' : String(avisos.naoLidas.value.length)))
const visiveis = computed(() => (filtroAvisos.value === 'todas' ? avisos.lista.value : avisos.naoLidas.value))
const gruposAvisos = computed(() => [
  { id: 'prazo', titulo: 'Vencem esta semana', itens: visiveis.value.filter((n) => n.tipo === 'prazo') },
  { id: 'nova', titulo: 'Novidades nas turmas', itens: visiveis.value.filter((n) => n.tipo === 'nova') },
].filter((g) => g.itens.length))
const turmaDe = (id: number) => turmas.lista.find((t) => t.id === id)
function urgencia(n: Notificacao) {
  if (n.tipo !== 'prazo') return undefined
  const h = (+new Date(n.quando) - Date.now()) / 36e5
  return h < 24 ? 'alta' : h < 72 ? 'media' : 'baixa'
}
function tempoCurto(n: Notificacao) {
  const h = Math.abs(+new Date(n.quando) - Date.now()) / 36e5
  const txt = h < 1 ? 'agora' : h < 24 ? `${Math.round(h)} h` : `${Math.round(h / 24)} d`
  return n.tipo === 'prazo' ? txt : `há ${txt}`
}
function abrirAviso(n: Notificacao) {
  avisos.marcar(n)
  avisosAbertos.value = false
  router.push(`/turmas/${n.atividade.turma}/atividades/${n.atividade.id}`)
}

/* Busca rápida: turmas e páginas */
const busca = ref('')
const buscaAberta = ref(false)
const caixaBusca = ref<HTMLElement | null>(null)
const campoBusca = ref<HTMLInputElement | null>(null)
const sem = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const resultados = computed(() => {
  const q = sem(busca.value.trim())
  const paginas = [...appNav, ...appNavFim, linkArquivadas].map((p) => ({ id: p.to, label: p.label, to: p.to, icon: p.icon, turma: null as null | (typeof turmas.lista)[number] }))
  const ts = turmas.lista.map((t) => ({ id: `t${t.id}`, label: t.nome, to: `/turmas/${t.id}`, icon: 'users' as const, turma: t }))
  const todos = [...ts, ...paginas]
  return (q ? todos.filter((r) => sem(r.label).includes(q)) : ts).slice(0, 7)
})
const realce = ref(0)
function irPara(to: string) {
  router.push(to)
  busca.value = ''
  buscaAberta.value = false
  campoBusca.value?.blur()
}
function teclaBusca(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') { e.preventDefault(); realce.value = Math.min(realce.value + 1, resultados.value.length - 1) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); realce.value = Math.max(realce.value - 1, 0) }
  else if (e.key === 'Enter' && resultados.value[realce.value]) irPara(resultados.value[realce.value]!.to)
  else if (e.key === 'Escape') { buscaAberta.value = false; campoBusca.value?.blur() }
}

function fora(e: Event) {
  const alvo = e.target as Node
  if (avisosAbertos.value && sino.value && !sino.value.contains(alvo)) avisosAbertos.value = false
  if (buscaAberta.value && caixaBusca.value && !caixaBusca.value.contains(alvo)) buscaAberta.value = false
}
function tecla(e: KeyboardEvent) {
  if (e.key === 'Escape') avisosAbertos.value = false
  const el = document.activeElement as HTMLElement | null
  const digitando = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
  if (e.key === '/' && !digitando) { e.preventDefault(); campoBusca.value?.focus() }
}
let espiarAvisos: number | undefined
onMounted(() => {
  if (auth.user) { avisos.carregar(); turmas.carregar() }
  // De 2 em 2 minutos procura novidades (e avisa no aparelho, se a pessoa ligou isso).
  espiarAvisos = window.setInterval(() => { if (auth.user) avisos.carregar() }, 120_000)
  document.addEventListener('pointerdown', fora)
  document.addEventListener('keydown', tecla)
})
onBeforeUnmount(() => {
  clearInterval(espiarAvisos)
  document.removeEventListener('pointerdown', fora)
  document.removeEventListener('keydown', tecla)
})
function abrirAvisos() {
  avisosAbertos.value = !avisosAbertos.value
  if (avisosAbertos.value) avisos.carregar(true)
}
watch(busca, () => (realce.value = 0))
function emBreve() {
  toast.show('Os atalhos de apps chegam em breve.', 'info')
}

function logout() {
  auth.logout()
  turmas.limpar()
  toast.show('Você saiu. Até a próxima aula!', 'info')
  router.push('/entrar')
}
</script>

<template>
  <header class="topbar">
    <button type="button" class="icon-btn only-mobile" aria-label="Abrir menu" @click="emit('menu')"><AppIcon name="menu" /></button>
    <button type="button" class="icon-btn only-desktop" :aria-label="collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'" :aria-pressed="collapsed" :title="collapsed ? 'Expandir menu' : 'Recolher menu'" @click="emit('collapse')"><AppIcon name="sidebar" /></button>
    <RouterLink to="/turmas" class="brand"><span class="mark" aria-hidden="true">§</span>{{ site.name }}</RouterLink>
    <span class="sep" aria-hidden="true" />

    <nav class="crumbs" aria-label="Trilha">
      <ol>
        <li v-for="(c, i) in crumbs" :key="i">
          <RouterLink v-if="c.to && i < crumbs.length - 1" :to="c.to">{{ c.label }}</RouterLink>
          <span v-else :aria-current="i === crumbs.length - 1 ? 'page' : undefined">{{ c.label }}</span>
        </li>
      </ol>
    </nav>

    <div ref="caixaBusca" class="busca" :data-aberta="buscaAberta || undefined">
      <AppIcon name="search" class="busca-ico" />
      <input
        ref="campoBusca" v-model="busca" type="search" class="busca-campo" placeholder="Buscar turmas e páginas" aria-label="Buscar turmas e páginas"
        role="combobox" aria-controls="busca-lista" :aria-expanded="buscaAberta" autocomplete="off"
        @focus="buscaAberta = true" @keydown="teclaBusca"
      />
      <kbd class="busca-kbd" aria-hidden="true">/</kbd>
      <Transition name="pop">
        <ul v-if="buscaAberta" id="busca-lista" class="busca-lista" role="listbox" aria-label="Resultados">
          <li v-if="!resultados.length" class="busca-vazio">Nada encontrado para “{{ busca }}”.</li>
          <li v-for="(r, i) in resultados" :key="r.id" role="option" :aria-selected="realce === i">
            <button type="button" class="busca-item" :data-realce="realce === i || undefined" @pointerenter="realce = i" @click="irPara(r.to)">
              <span v-if="r.turma" class="chip" :style="{ '--h': turmaHue(r.turma) }" aria-hidden="true">{{ siglaTurma(r.turma.nome) }}</span>
              <span v-else class="chip chip--pagina" aria-hidden="true"><AppIcon :name="r.icon" /></span>
              <span class="busca-txt">{{ r.label }}</span>
              <span class="busca-tipo">{{ r.turma ? (r.turma.papel === 'professor' ? 'Dou aula' : 'Estudo') : 'Página' }}</span>
            </button>
          </li>
        </ul>
      </Transition>
    </div>

    <div class="actions">
      <div class="grupo-acoes">
        <RouterLink to="/" class="icon-btn" aria-label="Página inicial do site" title="Página inicial do site"><AppIcon name="globe" /></RouterLink>
        <div ref="sino" class="sino">
          <button
            type="button" class="icon-btn" :aria-label="avisos.naoLidas.value.length ? `Notificações, ${avisos.naoLidas.value.length} novas` : 'Notificações'" title="Notificações"
            :aria-expanded="avisosAbertos" aria-controls="painel-avisos" :data-aberto="avisosAbertos || undefined" @click="abrirAvisos"
          >
            <AppIcon name="bell" />
            <span v-if="avisos.naoLidas.value.length" class="contador" aria-hidden="true">{{ contador }}</span>
          </button>
          <Transition name="pop">
            <section v-if="avisosAbertos" id="painel-avisos" class="avisos" role="dialog" aria-label="Notificações">
              <header class="avisos-cab">
                <div class="avisos-tit">
                  <h2>Notificações</h2>
                  <span v-if="avisos.naoLidas.value.length" class="avisos-novas">{{ avisos.naoLidas.value.length }} novas</span>
                </div>
                <button v-if="avisos.naoLidas.value.length" type="button" class="avisos-marcar" @click="avisos.marcarTodas()"><AppIcon name="checkAll" /> Ler todas</button>
              </header>
              <div class="avisos-abas" role="tablist" aria-label="Filtro">
                <button type="button" role="tab" :aria-selected="filtroAvisos === 'todas'" @click="filtroAvisos = 'todas'">Todas <span>{{ avisos.lista.value.length }}</span></button>
                <button type="button" role="tab" :aria-selected="filtroAvisos === 'nao-lidas'" @click="filtroAvisos = 'nao-lidas'">Não lidas <span>{{ avisos.naoLidas.value.length }}</span></button>
              </div>

              <div class="avisos-corpo" data-lenis-prevent>
                <div v-if="!gruposAvisos.length" class="avisos-vazio">
                  <span class="avisos-vazio-ico" aria-hidden="true"><AppIcon name="bellOff" /></span>
                  <strong>{{ filtroAvisos === 'todas' ? 'Tudo tranquilo por aqui' : 'Você leu tudo' }}</strong>
                  <span>Prazos da semana e atividades novas das suas turmas aparecem aqui.</span>
                </div>
                <section v-for="g in gruposAvisos" :key="g.id" class="avisos-grupo">
                  <h3 class="avisos-grupo-tit">{{ g.titulo }}</h3>
                  <ul role="list">
                    <li v-for="n in g.itens" :key="n.chave">
                      <button type="button" class="aviso" :data-lida="avisos.lida(n) || undefined" @click="abrirAviso(n)">
                        <span v-if="turmaDe(n.atividade.turma)" class="chip" :style="{ '--h': turmaHue(turmaDe(n.atividade.turma)!) }" aria-hidden="true">{{ siglaTurma(n.atividade.turma_nome) }}</span>
                        <span v-else class="chip chip--pagina" aria-hidden="true"><AppIcon name="fileText" /></span>
                        <span class="aviso-texto">
                          <span class="aviso-acao">{{ n.tipo === 'prazo' ? `${tipoLabel[n.atividade.tipo]} vence em breve` : `Nova ${tipoLabel[n.atividade.tipo].toLowerCase()}` }}</span>
                          <strong>{{ n.atividade.titulo }}</strong>
                          <span class="aviso-turma">{{ n.atividade.turma_nome }}</span>
                        </span>
                        <span class="aviso-lado">
                          <span class="aviso-tempo" :data-urgencia="urgencia(n)">{{ tempoCurto(n) }}</span>
                          <span v-if="!avisos.lida(n)" class="aviso-ponto" aria-label="Não lida" />
                        </span>
                      </button>
                    </li>
                  </ul>
                </section>
              </div>

              <footer class="avisos-pe">
                <RouterLink to="/a-fazer" @click="avisosAbertos = false"><AppIcon name="checkSquare" /> A fazer</RouterLink>
                <RouterLink to="/calendario" @click="avisosAbertos = false"><AppIcon name="calendar" /> Calendário</RouterLink>
              </footer>
            </section>
          </Transition>
        </div>
        <button type="button" class="icon-btn" aria-label="Apps" title="Apps" @click="emBreve"><AppIcon name="apps" /></button>
        <button type="button" class="icon-btn" :aria-label="dark ? 'Usar tema claro' : 'Usar tema escuro'" :title="dark ? 'Tema claro' : 'Tema escuro'" @click="ui.toggleTheme()"><AppIcon :name="dark ? 'sun' : 'moon'" /></button>
      </div>
      <UiDropdown v-if="auth.user" label="Conta" :items="account" class="acc">
        <template #trigger>
          <UserAvatar :name="auth.displayName" :foto="auth.user?.foto" size="sm" />
          <span class="acc-nome">{{ auth.displayName.split(' ')[0] }}</span>
          <AppIcon name="chevronDown" class="acc-seta" />
        </template>
      </UiDropdown>
    </div>
  </header>
</template>

<style scoped>
@layer components {
  .topbar {
    position: sticky; inset-block-start: 0; z-index: var(--z-header);
    display: flex; align-items: center; gap: var(--space-2); block-size: var(--topbar-h); padding: 0 var(--space-4);
    border-block-end: var(--line); background: var(--color-surface);
  }
  /* Botões de ícone redondos, com hover azul em círculo */
  .icon-btn {
    position: relative; display: grid; place-items: center; flex: none; inline-size: 2.5rem; aspect-ratio: 1; border-radius: 50%;
    color: var(--color-text-muted); transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui), scale var(--dur-fast) var(--ease-ui);
  }
  .icon-btn :deep(svg) { inline-size: 1.2rem; }
  .icon-btn[data-aberto] { background: var(--color-accent); color: var(--color-on-accent); }
  @media (hover: hover) { .icon-btn:not([data-aberto]):hover { background: color-mix(in srgb, var(--color-accent) 18%, transparent); color: var(--color-accent-text); } }
  .icon-btn:active { scale: 0.94; }
  .brand { display: flex; align-items: center; gap: var(--space-2); padding-inline: var(--space-2); font: 800 var(--text-lg) / 1 var(--font-display); letter-spacing: -0.03em; white-space: nowrap; }
  .mark { color: var(--color-accent); }
  .sep { inline-size: 1px; block-size: 1.5rem; margin-inline: var(--space-2); background: var(--color-line); }
  .crumbs { flex: 1 1 0; min-inline-size: 0; }
  .crumbs ol { display: flex; align-items: center; gap: var(--space-2); overflow: hidden; white-space: nowrap; font-size: var(--text-sm); }
  .crumbs li { display: flex; align-items: center; gap: var(--space-2); min-inline-size: 0; color: var(--color-text-muted); }
  .crumbs li:not(:last-child)::after { content: "/"; opacity: 0.5; }
  .crumbs a { padding: 0.3rem 0.55rem; margin: -0.3rem -0.55rem; border-radius: var(--radius-full); transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui); }
  .crumbs [aria-current] { color: var(--color-text); font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
  @media (hover: hover) { .crumbs a:hover { background: color-mix(in srgb, var(--color-accent) 12%, transparent); color: var(--color-text); } }

  /* Busca */
  .busca { position: relative; display: none; align-items: center; flex: 0 1 24rem; min-inline-size: 12rem; }
  .busca-ico { position: absolute; inset-inline-start: 0.9rem; inline-size: 1.05rem; color: var(--color-text-muted); pointer-events: none; }
  .busca-campo {
    inline-size: 100%; block-size: 2.5rem; padding: 0 2.6rem 0 2.6rem; border: var(--line); border-radius: var(--radius-full);
    background: var(--color-bg); color: var(--color-text); font-size: var(--text-sm);
    transition: border-color var(--dur-fast) var(--ease-ui), box-shadow var(--dur-fast) var(--ease-ui);
  }
  .busca-campo::placeholder { color: var(--color-text-muted); }
  .busca-campo::-webkit-search-cancel-button { display: none; }
  .busca-campo:focus { outline: none; border-color: var(--color-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 22%, transparent); }
  .busca-kbd { position: absolute; inset-inline-end: 0.7rem; display: grid; place-items: center; min-inline-size: 1.4rem; block-size: 1.4rem; border: var(--line); border-radius: 0.35rem; color: var(--color-text-muted); font: 600 var(--text-xs) / 1 var(--font-mono); pointer-events: none; }
  .busca[data-aberta] .busca-kbd { opacity: 0; }
  .busca-lista {
    position: absolute; inset: calc(100% + var(--space-2)) 0 auto 0; z-index: var(--z-dropdown, 40); display: grid; gap: 2px; padding: var(--space-2);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); box-shadow: 0 24px 48px -24px oklch(0% 0 0 / 0.7);
  }
  .busca-item { display: flex; align-items: center; gap: var(--space-3); inline-size: 100%; min-block-size: 2.6rem; padding: 0 var(--space-3); border-radius: var(--radius-sm); text-align: start; }
  .busca-item[data-realce] { background: color-mix(in srgb, var(--color-accent) 14%, transparent); }
  .busca-txt { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-sm); font-weight: 600; }
  .busca-tipo { color: var(--color-text-muted); font: 500 0.66rem / 1 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; }
  .busca-vazio { padding: var(--space-3); color: var(--color-text-muted); font-size: var(--text-sm); }

  .chip {
    display: grid; place-items: center; flex: none; inline-size: 2rem; aspect-ratio: 1; border-radius: var(--radius-sm);
    background: linear-gradient(135deg, oklch(58% 0.15 var(--h)), oklch(42% 0.13 calc(var(--h) + 20))); color: oklch(98% 0.01 var(--h));
    font: 700 0.62rem / 1 var(--font-mono); letter-spacing: 0.03em;
  }
  .chip--pagina { background: var(--color-surface-2); color: var(--color-text-muted); }
  .chip--pagina :deep(svg) { inline-size: 1rem; }

  /* Ações: os ícones ficam juntos numa cápsula; a conta mostra foto, nome e seta */
  .actions { display: flex; align-items: center; gap: var(--space-3); margin-inline-start: auto; }
  .grupo-acoes { display: flex; align-items: center; gap: 2px; padding: 3px; border: var(--line); border-radius: var(--radius-full); background: var(--color-bg); }
  .acc :deep(.trigger) {
    display: flex; align-items: center; gap: var(--space-2); block-size: 2.75rem; padding: 0 var(--space-3) 0 4px;
    border: var(--line); border-radius: var(--radius-full); background: var(--color-bg); color: var(--color-text); font-weight: 600;
    transition: border-color var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui);
  }
  @media (hover: hover) { .acc :deep(.trigger:hover) { border-color: var(--color-accent); background: color-mix(in srgb, var(--color-accent) 10%, var(--color-bg)); } }
  .acc-nome { max-inline-size: 7rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-sm); }
  .acc-seta { inline-size: 1rem; color: var(--color-text-muted); }

  /* Sino e contador */
  .sino { position: relative; }
  .contador {
    position: absolute; inset: 3px 2px auto auto; display: grid; place-items: center; min-inline-size: 0.95rem; block-size: 0.95rem; padding-inline: 0.22rem;
    border-radius: var(--radius-full); background: oklch(60% 0.2 25); color: #fff; font: 500 0.58rem / 1 var(--font-mono); letter-spacing: -0.02em;
    box-shadow: 0 0 0 1.5px var(--color-surface); animation: pulo 0.5s var(--ease-soft);
  }
  @keyframes pulo { from { scale: 0.4; } to { scale: 1; } }
  @media (prefers-reduced-motion: reduce) { .contador { animation: none; } }

  /* Painel de notificações */
  .avisos {
    position: absolute; inset: calc(100% + 10px) -4.5rem auto auto; z-index: var(--z-dropdown, 40);
    display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; inline-size: min(25rem, calc(100vw - 1.5rem)); max-block-size: min(36rem, calc(100dvh - var(--topbar-h) - 2rem));
    overflow: hidden; border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface);
    box-shadow: 0 30px 60px -28px oklch(0% 0 0 / 0.75), 0 0 0 1px oklch(0% 0 0 / 0.08);
  }
  .avisos-cab { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding: var(--space-4) var(--space-4) var(--space-2); }
  .avisos-tit { display: flex; align-items: center; gap: var(--space-2); }
  .avisos-tit h2 { font: 700 var(--text-lg) / 1 var(--font-display); letter-spacing: -0.02em; }
  .avisos-novas { white-space: nowrap; padding: 0.25rem 0.55rem; border-radius: var(--radius-full); background: oklch(62% 0.21 25 / 0.16); color: oklch(72% 0.17 25); font: 700 var(--text-xs) / 1 var(--font-text); }
  .avisos-marcar { white-space: nowrap; display: inline-flex; align-items: center; gap: var(--space-1); padding: 0.35rem 0.6rem; border-radius: var(--radius-full); color: var(--color-accent-text); font-size: var(--text-xs); font-weight: 600; }
  .avisos-marcar :deep(svg) { inline-size: 0.95rem; }
  @media (hover: hover) { .avisos-marcar:hover { background: color-mix(in srgb, var(--color-accent) 12%, transparent); } }
  .avisos-abas { display: flex; gap: var(--space-4); padding: 0 var(--space-4); border-block-end: var(--line); }
  .avisos-abas button { display: inline-flex; align-items: center; gap: var(--space-2); padding: var(--space-2) 0 var(--space-3); border-block-end: 2px solid transparent; margin-block-end: -1px; color: var(--color-text-muted); font-size: var(--text-sm); font-weight: 600; }
  .avisos-abas button span { padding: 0.1rem 0.4rem; border-radius: var(--radius-full); background: var(--color-surface-2); font: 600 var(--text-xs) / 1.3 var(--font-mono); }
  .avisos-abas button[aria-selected="true"] { border-block-end-color: var(--color-accent); color: var(--color-text); }
  .avisos-corpo { display: grid; align-content: start; gap: var(--space-2); overflow-y: auto; overscroll-behavior: contain; padding: var(--space-2); scrollbar-width: thin; }
  .avisos-grupo { display: grid; gap: 2px; }
  .avisos-grupo-tit { padding: var(--space-2) var(--space-2) var(--space-1); color: var(--color-text-muted); font: 500 0.66rem / 1.3 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; }
  .aviso {
    position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: var(--space-3); inline-size: 100%;
    padding: var(--space-3); border-radius: var(--radius-sm); text-align: start; transition: background-color var(--dur-fast) var(--ease-ui);
  }
  .aviso:not([data-lida]) { background: color-mix(in srgb, var(--color-accent) 7%, transparent); }
  @media (hover: hover) { .aviso:hover { background: color-mix(in srgb, var(--color-accent) 14%, transparent); } }
  .aviso .chip { inline-size: 2.4rem; font-size: 0.7rem; }
  .aviso-texto { display: grid; gap: 2px; min-inline-size: 0; }
  .aviso-acao { color: var(--color-accent-text); font-size: var(--text-xs); font-weight: 600; }
  .aviso-texto strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-sm); }
  .aviso[data-lida] strong { font-weight: 500; color: var(--color-text-muted); }
  .aviso-turma { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-muted); font-size: var(--text-xs); }
  .aviso-lado { display: grid; justify-items: end; gap: var(--space-2); }
  .aviso-tempo { padding: 0.2rem 0.45rem; border-radius: var(--radius-full); background: var(--color-surface-2); color: var(--color-text-muted); font: 600 0.68rem / 1.2 var(--font-mono); white-space: nowrap; }
  .aviso-tempo[data-urgencia="alta"] { background: oklch(62% 0.21 25 / 0.18); color: oklch(74% 0.16 25); }
  .aviso-tempo[data-urgencia="media"] { background: oklch(78% 0.15 70 / 0.18); color: oklch(82% 0.14 75); }
  .aviso-ponto { inline-size: 0.5rem; aspect-ratio: 1; border-radius: 50%; background: var(--color-accent); }
  .avisos-vazio { display: grid; justify-items: center; gap: var(--space-2); padding: var(--space-8) var(--space-4); text-align: center; color: var(--color-text-muted); font-size: var(--text-sm); }
  .avisos-vazio strong { color: var(--color-text); font-size: var(--text-md); }
  .avisos-vazio-ico { display: grid; place-items: center; inline-size: 3rem; aspect-ratio: 1; border-radius: 50%; background: var(--color-surface-2); }
  .avisos-pe { display: grid; grid-template-columns: 1fr 1fr; border-block-start: var(--line); }
  .avisos-pe a { display: flex; align-items: center; justify-content: center; gap: var(--space-2); min-block-size: 2.9rem; color: var(--color-accent-text); font-size: var(--text-sm); font-weight: 600; text-decoration: none; }
  .avisos-pe a + a { border-inline-start: var(--line); }
  .avisos-pe :deep(svg) { inline-size: 1rem; }
  @media (hover: hover) { .avisos-pe a:hover { background: color-mix(in srgb, var(--color-accent) 10%, transparent); } }

  .pop-enter-active, .pop-leave-active { transition: opacity var(--dur-fast) var(--ease-ui), translate var(--dur-fast) var(--ease-soft); }
  .pop-enter-from, .pop-leave-to { opacity: 0; translate: 0 -6px; }
  .only-desktop { display: none; }
  @media (width < 40rem) {
    .topbar { gap: 0; padding-inline: var(--space-2); }
    .crumbs, .sep, .acc-nome, .acc-seta { display: none; }
    .actions { gap: var(--space-1); }
    .grupo-acoes { padding: 0; border: 0; background: none; }
    .grupo-acoes > .icon-btn:first-child { display: none; }
    .icon-btn { inline-size: 2.3rem; }
    .acc :deep(.trigger) { padding: 0; border: 0; background: none; block-size: auto; }
    .brand { padding-inline: var(--space-1); }
    .avisos { position: fixed; inset: calc(var(--topbar-h) + 6px) 0.75rem auto 0.75rem; inline-size: auto; }
  }
  @media (width >= 64rem) { .only-mobile { display: none; } .only-desktop { display: grid; } .busca { display: flex; } }
}
</style>
