<script setup lang="ts">
/** Galeria de modelos prontos, com filtro por tipo e prévia de como o aluno vê cada um. */
import { computed, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UiModal from '@/components/kit/UiModal.vue'
import BlocoView from '@/components/blocos/BlocoView.vue'
import { FILTROS_MODELO, blocosDoModelo, filtrarModelos, type FiltroModelo, type Modelo } from '@/composables/modelos'
import { infoBloco, numerarQuestoes } from '@/composables/blocos'
import { nomeAtividade } from '@/composables/turma'

const emit = defineEmits<{ usar: [m: Modelo] }>()

const filtro = ref<FiltroModelo>('todos')
const lista = computed(() => filtrarModelos(filtro.value))

const aberto = ref<Modelo | null>(null)
const previaAberta = computed({ get: () => aberto.value !== null, set: (v) => { if (!v) aberto.value = null } })
const blocos = computed(() => (aberto.value ? blocosDoModelo(aberto.value) : []))
const numeros = computed(() => numerarQuestoes(blocos.value, (b) => b._k))
/** Nomes dos blocos sem repetir, para mostrar do que o modelo é feito. */
const pecas = (m: Modelo) => [...new Set(m.partes.map(([t]) => infoBloco(t).nome))]

function usar(m: Modelo) {
  aberto.value = null
  emit('usar', m)
}
</script>

<template>
  <section class="galeria" aria-labelledby="modelos-titulo">
    <header class="galeria-topo">
      <div>
        <h2 id="modelos-titulo" class="galeria-titulo">Modelos prontos</h2>
        <p class="muted">Comece de um exemplo já preenchido e troque o texto. Abra a prévia para ver como fica para o aluno.</p>
      </div>
      <div class="filtros" role="radiogroup" aria-label="Filtrar modelos">
        <button
          v-for="f in FILTROS_MODELO" :key="f.id" type="button" role="radio" class="filtro"
          :aria-checked="filtro === f.id" @click="filtro = f.id"
        >{{ f.nome }}</button>
      </div>
    </header>

    <ul class="grade" role="list">
      <li v-for="m in lista" :key="m.id" class="modelo">
        <div class="modelo-topo">
          <span class="modelo-ico" aria-hidden="true"><AppIcon :name="m.icone" /></span>
          <span class="modelo-tipo">{{ nomeAtividade(m) }} · {{ m.partes.length }} blocos</span>
        </div>
        <strong class="modelo-nome">{{ m.nome }}</strong>
        <p class="modelo-desc">{{ m.desc }}</p>
        <div class="modelo-acoes">
          <UiButton label="Ver prévia" icon="eye" variant="ghost" size="sm" @click="aberto = m" />
          <UiButton label="Usar" icon="arrowRight" variant="secondary" size="sm" @click="usar(m)" />
        </div>
      </li>
    </ul>

    <UiModal v-model="previaAberta" :title="aberto?.nome ?? ''" :description="aberto ? nomeAtividade(aberto) : ''" size="lg">
      <div v-if="aberto" class="previa">
        <aside class="previa-sobre">
          <div>
            <p class="rotulo">Como funciona</p>
            <p>{{ aberto.explica }}</p>
          </div>
          <div>
            <p class="rotulo">Quando usar</p>
            <p>{{ aberto.quando }}</p>
          </div>
          <div>
            <p class="rotulo">Feito com</p>
            <ul class="pecas" role="list"><li v-for="p in pecas(aberto)" :key="p">{{ p }}</li></ul>
          </div>
          <p class="nota">O texto é só um exemplo. Depois de usar, você edita tudo.</p>
        </aside>
        <div class="previa-tela" aria-label="Como o aluno vê">
          <p class="rotulo">Como o aluno vê</p>
          <div class="previa-blocos">
            <BlocoView v-for="b in blocos" :key="b._k" :bloco="b" :numero="numeros.get(b._k)" respondendo />
          </div>
        </div>
      </div>
      <template #footer>
        <UiButton label="Fechar" variant="ghost" @click="aberto = null" />
        <UiButton v-if="aberto" label="Usar este modelo" icon="check" variant="primary" @click="usar(aberto)" />
      </template>
    </UiModal>
  </section>
</template>

<style scoped>
@layer components {
  .galeria { display: grid; gap: var(--space-6); }
  .galeria-topo { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: var(--space-4); }
  .galeria-topo > div:first-child { display: grid; gap: var(--space-1); max-inline-size: 38rem; }
  .galeria-titulo { font: 700 var(--text-xl) / 1.1 var(--font-display); letter-spacing: -0.02em; }
  .filtros { display: flex; flex-wrap: wrap; gap: var(--space-1); padding: 3px; border: var(--line); border-radius: var(--radius-sm); }
  .filtro { padding: var(--space-2) var(--space-3); border-radius: calc(var(--radius-sm) - 2px); color: var(--color-text-muted); font-size: var(--text-sm); font-weight: 600; }
  .filtro[aria-checked="true"] { background: var(--color-text); color: var(--color-bg); }
  @media (hover: hover) { .filtro:not([aria-checked="true"]):hover { color: var(--color-text); background: var(--color-surface-2); } }

  .grade { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); margin: 0; padding: 0; }
  .modelo {
    display: grid; grid-template-rows: auto auto 1fr auto; gap: var(--space-2); padding: var(--space-5, 1.25rem);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface);
    transition: border-color var(--dur-fast, 0.2s);
  }
  @media (hover: hover) { .modelo:hover { border-color: color-mix(in oklch, var(--color-text) 35%, transparent); } }
  .modelo-topo { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); margin-block-end: var(--space-2); }
  .modelo-ico { display: grid; place-items: center; inline-size: 2.25rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-accent-text); }
  .modelo-tipo { color: var(--color-text-muted); font: 500 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.06em; }
  .modelo-nome { font: 650 var(--text-md) / 1.2 var(--font-display); }
  .modelo-desc { margin: 0; color: var(--color-text-muted); font-size: var(--text-sm); }
  .modelo-acoes { display: flex; justify-content: space-between; gap: var(--space-2); margin-block-start: var(--space-2); padding-block-start: var(--space-3); border-block-start: var(--line); }

  .previa { display: grid; gap: var(--space-6); }
  @media (min-width: 52rem) { .previa { grid-template-columns: 15rem minmax(0, 1fr); } }
  .previa-sobre { display: grid; gap: var(--space-5, 1.25rem); align-content: start; }
  .previa-sobre p { margin: 0; font-size: var(--text-sm); }
  .rotulo { margin: 0 0 var(--space-2) !important; color: var(--color-text-muted); font: 600 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; }
  .pecas { display: flex; flex-wrap: wrap; gap: var(--space-1); margin: 0; padding: 0; }
  .pecas li { padding: 2px var(--space-2); border: var(--line); border-radius: var(--radius-sm); font-size: var(--text-xs); }
  .nota { color: var(--color-text-muted); font-size: var(--text-xs); }
  .previa-tela { min-inline-size: 0; }
  .previa-blocos {
    display: grid; gap: var(--space-6); max-block-size: min(62vh, 40rem); overflow-y: auto; padding: var(--space-6);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-bg);
  }
}
</style>
