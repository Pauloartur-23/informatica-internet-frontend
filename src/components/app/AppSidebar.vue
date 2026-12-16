<script setup lang="ts">
/**
 * Sidebar da área logada (embaixo da topbar):
 * botão de nova turma, páginas principais, "Minhas turmas" (abre e fecha a lista de todas as turmas)
 * e, presos no pé, Turmas arquivadas e Configurações.
 * `collapsed` mostra só os ícones (desktop). No celular ela fica dentro de um drawer.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '@/components/kit/AppIcon.vue'
import { appNav, appNavFim, type AppNavItem } from '@/config/app'
import { useTurmasStore } from '@/stores/turmas'
import { siglaTurma, turmaHue } from '@/composables/turma'

defineProps<{ collapsed?: boolean }>()
const emit = defineEmits<{ navigate: [] }>()
const route = useRoute()
const turmas = useTurmasStore()
onMounted(() => turmas.carregar())

const CHAVE = 'sala:turmas-abertas'
const lerAberto = () => { try { return localStorage.getItem(CHAVE) !== '0' } catch { return true } }
const aberto = ref(lerAberto())
watch(aberto, (v) => { try { localStorage.setItem(CHAVE, v ? '1' : '0') } catch { /* sem storage */ } })

const ativo = (item: AppNavItem) => route.path === item.to
const turmaAtual = computed(() => (route.params.id ? Number(route.params.id) : null))
const grupos = computed(() => [
  { id: 'ensino', label: 'Dou aula', lista: turmas.ensino },
  { id: 'estudo', label: 'Estudo', lista: turmas.estudo },
].filter((g) => g.lista.length))
const dentroDeTurmas = computed(() => route.path === '/turmas/todas' || turmaAtual.value !== null)
</script>

<template>
  <div class="sidebar" :data-collapsed="collapsed || undefined">
    <RouterLink to="/turmas?nova=1" class="nova volume volume--cheio" :title="collapsed ? 'Nova turma' : undefined" @click="emit('navigate')">
      <AppIcon name="plus" /><span class="hide-c">Nova turma</span>
    </RouterLink>

    <nav class="nav" aria-label="Área logada" data-lenis-prevent>
      <ul role="list">
        <li v-for="item in appNav" :key="item.to">
          <RouterLink :to="item.to" class="link" :aria-current="ativo(item) ? 'page' : undefined" :title="collapsed ? item.label : undefined" @click="emit('navigate')">
            <AppIcon :name="item.icon" /><span class="hide-c grow">{{ item.label }}</span>
          </RouterLink>
        </li>
      </ul>

      <section class="turmas" :data-aberto="aberto || undefined">
        <div class="turmas-cab">
          <RouterLink to="/turmas/todas" class="link" :aria-current="route.path === '/turmas/todas' ? 'page' : undefined" :data-dentro="dentroDeTurmas || undefined" :title="collapsed ? 'Minhas turmas' : undefined" @click="emit('navigate')">
            <AppIcon name="users" /><span class="hide-c grow">Minhas turmas</span>
            <span v-if="turmas.lista.length" class="hide-c conta">{{ turmas.lista.length }}</span>
          </RouterLink>
          <button type="button" class="abrir hide-c" :aria-expanded="aberto" aria-controls="lista-turmas" :aria-label="aberto ? 'Fechar lista de turmas' : 'Abrir lista de turmas'" @click="aberto = !aberto">
            <AppIcon name="chevronDown" />
          </button>
        </div>
        <div id="lista-turmas" class="turmas-corpo">
          <div class="turmas-dentro">
            <p v-if="!turmas.lista.length && turmas.carregado" class="hide-c vazio">Nenhuma turma ainda.</p>
            <div v-for="g in grupos" :key="g.id" class="grupo">
              <p class="hide-c grupo-nome">{{ g.label }}</p>
              <ul role="list">
                <li v-for="t in g.lista" :key="t.id">
                  <RouterLink :to="`/turmas/${t.id}`" class="link turma" :aria-current="turmaAtual === t.id ? 'page' : undefined" :title="collapsed ? t.nome : undefined" @click="emit('navigate')">
                    <span class="chip" :style="{ '--h': turmaHue(t) }" aria-hidden="true">{{ siglaTurma(t.nome) }}</span>
                    <span class="hide-c grow">{{ t.nome }}</span>
                  </RouterLink>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </nav>

    <ul role="list" class="pe">
      <li v-for="item in appNavFim" :key="item.to">
        <RouterLink :to="item.to" class="link" :aria-current="ativo(item) ? 'page' : undefined" :title="collapsed ? item.label : undefined" @click="emit('navigate')">
          <AppIcon :name="item.icon" /><span class="hide-c grow">{{ item.label }}</span>
        </RouterLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
@layer components {
  .sidebar {
    display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; gap: var(--space-4);
    block-size: 100%; padding: var(--space-6) var(--space-4) var(--space-4);
  }
  .nova {
    display: flex; align-items: center; justify-content: center; gap: var(--space-2); min-block-size: 3rem;
    border: 1px solid transparent; border-radius: var(--radius-sm); font-weight: 700; text-decoration: none;
  }
  .nova :deep(svg) { inline-size: 1.15rem; }
  .nav { display: grid; align-content: start; gap: var(--space-4); overflow-y: auto; margin-inline: -6px; padding: var(--space-1) 6px; scrollbar-width: thin; }
  ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .grow { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: start; }
  .link {
    position: relative; display: flex; align-items: center; gap: var(--space-4); min-block-size: 2.9rem; padding: 0 var(--space-4);
    border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: var(--text-md); font-weight: 600; text-decoration: none;
    transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui), padding-inline-start var(--dur-base) var(--ease-soft);
  }
  .link :deep(svg) { inline-size: 1.3rem; flex: none; transition: translate var(--dur-base) var(--ease-soft); }
  /* Página atual: faixa azul clarinha com traço à esquerda */
  .link[aria-current="page"] { background: color-mix(in srgb, var(--color-accent) 18%, transparent); color: var(--color-accent-text); box-shadow: inset 3px 0 0 var(--color-accent); }
  .link[data-dentro]:not([aria-current]) { color: var(--color-text); }
  @media (hover: hover) {
    .link:not([aria-current="page"]):hover { background: color-mix(in srgb, var(--color-accent) 9%, transparent); color: var(--color-text); }
    .link:hover :deep(svg) { translate: 2px 0; }
  }

  /* Minhas turmas */
  .turmas { display: grid; gap: var(--space-1); padding-block-start: var(--space-4); border-block-start: var(--line); }
  .turmas-cab { position: relative; display: flex; align-items: center; }
  .turmas-cab .link { flex: 1; padding-inline-end: 3rem; }
  .conta { padding: 0.1rem 0.45rem; border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-text-muted); font: 600 var(--text-xs) / 1.4 var(--font-mono); }
  .abrir {
    position: absolute; inset-inline-end: var(--space-1); display: grid; place-items: center; inline-size: 2.25rem; aspect-ratio: 1;
    border-radius: var(--radius-full); color: var(--color-text-muted); transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui);
  }
  .abrir :deep(svg) { inline-size: 1.1rem; transition: rotate var(--dur-base) var(--ease-soft); }
  .turmas:not([data-aberto]) .abrir :deep(svg) { rotate: -90deg; }
  @media (hover: hover) { .abrir:hover { background: color-mix(in srgb, var(--color-accent) 14%, transparent); color: var(--color-accent-text); } }
  .turmas-corpo { display: grid; grid-template-rows: 1fr; transition: grid-template-rows var(--dur-base) var(--ease-soft); }
  .turmas:not([data-aberto]) .turmas-corpo { grid-template-rows: 0fr; }
  .turmas-dentro { display: grid; gap: var(--space-3); min-block-size: 0; overflow: hidden; padding-inline-start: var(--space-4); }
  .turmas[data-aberto] .turmas-dentro { padding-block: var(--space-2); }
  .grupo { display: grid; gap: var(--space-1); border-inline-start: var(--line); padding-inline-start: var(--space-2); }
  .grupo-nome { padding: var(--space-1) var(--space-3); color: var(--color-text-muted); font: 500 var(--text-xs) / 1.3 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; }
  .turma { min-block-size: 2.5rem; gap: var(--space-3); padding-inline: var(--space-3); font-size: var(--text-sm); }
  .chip {
    display: grid; place-items: center; flex: none; inline-size: 1.75rem; aspect-ratio: 1; border-radius: var(--radius-sm);
    background: linear-gradient(135deg, oklch(58% 0.15 var(--h)), oklch(42% 0.13 calc(var(--h) + 20))); color: oklch(98% 0.01 var(--h));
    font: 700 0.62rem / 1 var(--font-mono); letter-spacing: 0.03em;
  }
  .vazio { padding: var(--space-2) var(--space-3); color: var(--color-text-muted); font-size: var(--text-sm); }

  /* Pé */
  .pe { padding-block-start: var(--space-4); border-block-start: var(--line); }

  /* Recolhida: só ícones */
  .sidebar[data-collapsed] { padding-inline: var(--space-2); justify-items: center; }
  .sidebar[data-collapsed] .hide-c { display: none; }
  .sidebar[data-collapsed] .nav { margin: 0; padding: 0; justify-items: center; }
  .sidebar[data-collapsed] .link, .sidebar[data-collapsed] .nova { justify-content: center; inline-size: 2.75rem; padding: 0; }
  .sidebar[data-collapsed] .turmas-cab .link { padding: 0; }
  .sidebar[data-collapsed] .turmas-dentro, .sidebar[data-collapsed] .grupo { padding: 0; border: 0; }
  .sidebar[data-collapsed] .turmas-corpo { grid-template-rows: 1fr; }
}
</style>
