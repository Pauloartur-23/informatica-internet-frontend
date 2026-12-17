<script setup lang="ts">
/**
 * Barra de formatação do editor, no estilo do Google Docs: fonte, tamanho, negrito, itálico,
 * sublinhado, alinhamento e cor. Age no bloco de texto selecionado; sem bloco, fica desligada.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import { ALINHAMENTOS, CORES_TEXTO, FONTES, TAMANHOS_TEXTO, TAMANHOS_TITULO } from '@/composables/blocos'

const props = defineProps<{ dados: Record<string, any> | null; titulo?: boolean; nome?: string }>()
const off = computed(() => !props.dados)
const tamanhos = computed(() => (props.titulo ? TAMANHOS_TITULO : TAMANHOS_TEXTO))
const padraoPx = computed(() => (props.titulo ? 30 : 17))

const px = computed<number>(() => {
  const d = props.dados
  if (!d) return padraoPx.value
  return tamanhos.value.find((t) => t.id === d.tamanho)?.px ?? (Number(d.tamanho) || padraoPx.value)
})
function definirPx(v: number) {
  if (!props.dados || !Number.isFinite(v)) return
  props.dados.tamanho = Math.min(120, Math.max(10, Math.round(v)))
}
function lerPx(e: Event) {
  const v = Number((e.target as HTMLInputElement).value)
  if (v >= 10 && v <= 120) definirPx(v)
}
const fonte = computed({
  get: () => String(props.dados?.fonte ?? (props.titulo ? 'display' : 'text')),
  set: (v: string) => { if (props.dados) props.dados.fonte = v },
})
const fonteCss = computed(() => FONTES.find((f) => f.id === fonte.value)?.css)
const negrito = computed(() => (props.dados?.negrito ?? props.titulo) === true)
function alternar(campo: 'negrito' | 'italico' | 'sublinhado') {
  if (!props.dados) return
  props.dados[campo] = campo === 'negrito' ? !negrito.value : !props.dados[campo]
}
const alinhar = computed(() => String(props.dados?.alinhar ?? 'start'))
const cor = computed(() => CORES_TEXTO.find((c) => c.id === (props.dados?.cor ?? '')) ?? CORES_TEXTO[0])
function limpar() {
  if (!props.dados) return
  for (const k of ['fonte', 'tamanho', 'negrito', 'italico', 'sublinhado', 'alinhar', 'cor']) delete props.dados[k]
}

const coresAbertas = ref(false)
const caixaCor = ref<HTMLElement | null>(null)
const fechar = (e: Event) => { if (caixaCor.value && !caixaCor.value.contains(e.target as Node)) coresAbertas.value = false }
onMounted(() => document.addEventListener('pointerdown', fechar))
onBeforeUnmount(() => document.removeEventListener('pointerdown', fechar))
</script>

<template>
  <div class="fmt" role="toolbar" aria-label="Formatar texto" :data-off="off || undefined">
    <span class="fmt-nome" :title="nome ?? 'Formatar'"><AppIcon name="type" /><span class="fmt-nome-txt">{{ nome ?? 'Formatar' }}</span></span>

    <label class="fmt-fonte" title="Fonte">
      <span class="visually-hidden">Fonte</span>
      <select v-model="fonte" :disabled="off" :style="{ fontFamily: fonteCss }">
        <option v-for="f in FONTES" :key="f.id" :value="f.id" :style="{ fontFamily: f.css }">{{ f.nome }}</option>
      </select>
      <AppIcon name="chevronDown" class="fmt-seta" />
    </label>

    <span class="fmt-sep" aria-hidden="true" />

    <span class="fmt-grupo" aria-label="Tamanho">
      <button type="button" class="fmt-btn" :disabled="off" title="Diminuir tamanho" aria-label="Diminuir tamanho" @click="definirPx(px - 1)"><AppIcon name="minus" /></button>
      <input class="fmt-px" type="number" min="10" max="120" :value="px" :disabled="off" aria-label="Tamanho da letra em pixels" @change="lerPx" @keydown.enter="lerPx" />
      <button type="button" class="fmt-btn" :disabled="off" title="Aumentar tamanho" aria-label="Aumentar tamanho" @click="definirPx(px + 1)"><AppIcon name="plus" /></button>
    </span>
    <span class="fmt-seg" role="radiogroup" aria-label="Tamanhos prontos">
      <button
        v-for="t in tamanhos" :key="t.id" type="button" role="radio" :disabled="off"
        :aria-checked="dados?.tamanho === t.id" :title="`${t.nome} (${t.px}px)`" @click="dados && (dados.tamanho = t.id)"
      >{{ t.nome[0] }}</button>
    </span>

    <span class="fmt-sep" aria-hidden="true" />

    <button type="button" class="fmt-btn" :disabled="off" :aria-pressed="negrito" title="Negrito" aria-label="Negrito" @click="alternar('negrito')"><AppIcon name="bold" /></button>
    <button type="button" class="fmt-btn" :disabled="off" :aria-pressed="!!dados?.italico" title="Itálico" aria-label="Itálico" @click="alternar('italico')"><AppIcon name="italic" /></button>
    <button type="button" class="fmt-btn" :disabled="off" :aria-pressed="!!dados?.sublinhado" title="Sublinhado" aria-label="Sublinhado" @click="alternar('sublinhado')"><AppIcon name="underline" /></button>

    <div ref="caixaCor" class="fmt-cor-caixa">
      <button type="button" class="fmt-btn fmt-cor" :disabled="off" :aria-expanded="coresAbertas" title="Cor do texto" aria-label="Cor do texto" @click="coresAbertas = !coresAbertas">
        <span class="fmt-a">A</span><span class="fmt-barra" :style="{ background: cor.css || 'var(--color-text)' }" />
      </button>
      <div v-if="coresAbertas && !off" class="fmt-cores" role="radiogroup" aria-label="Cor do texto">
        <button
          v-for="c in CORES_TEXTO" :key="c.id" type="button" role="radio" class="fmt-amostra" :aria-checked="cor.id === c.id"
          :title="c.nome" :aria-label="c.nome" :style="{ '--c': c.css || 'var(--color-text)' }"
          @click="dados && (dados.cor = c.id || undefined); coresAbertas = false"
        />
      </div>
    </div>

    <span class="fmt-sep" aria-hidden="true" />

    <span class="fmt-grupo" role="radiogroup" aria-label="Alinhamento">
      <button
        v-for="a in ALINHAMENTOS" :key="a.id" type="button" role="radio" class="fmt-btn" :disabled="off"
        :aria-checked="alinhar === a.id" :title="a.nome" :aria-label="a.nome" @click="dados && (dados.alinhar = a.id)"
      ><AppIcon :name="a.icone" /></button>
    </span>

    <span class="fmt-sep" aria-hidden="true" />
    <button type="button" class="fmt-btn fmt-limpar" :disabled="off" title="Limpar formatação" @click="limpar"><AppIcon name="x" /><span class="fmt-limpar-txt">Limpar</span></button>

    <p v-if="off" class="fmt-dica">Clique num parágrafo, título, lista ou citação para formatar.</p>
  </div>
</template>

<style scoped>
@layer components {
  .fmt {
    display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1);
    padding: var(--space-1) var(--space-2); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface);
  }
  .fmt-nome { display: inline-flex; align-items: center; gap: var(--space-2); padding-inline: var(--space-2) var(--space-3); color: var(--color-accent-text); font: 600 var(--text-xs) / 1 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; }
  .fmt[data-off] .fmt-nome { color: var(--color-text-muted); }
  @media (max-width: 95rem) { .fmt-nome-txt, .fmt-limpar-txt { display: none; } .fmt-fonte select { min-inline-size: 8.5rem; } }
  .fmt-sep { inline-size: 1px; block-size: 1.5rem; margin-inline: var(--space-1); background: var(--color-line); }
  .fmt-grupo { display: inline-flex; align-items: center; gap: 2px; }
  .fmt-btn {
    display: inline-grid; grid-auto-flow: column; place-items: center; gap: var(--space-1); min-inline-size: 2.25rem; block-size: 2.25rem; padding-inline: var(--space-1);
    border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: var(--text-sm); font-weight: 600;
    transition: background-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui);
  }
  .fmt-btn :deep(svg) { inline-size: 1.05rem; }
  .fmt-btn:disabled, .fmt select:disabled, .fmt-px:disabled, .fmt-seg button:disabled { opacity: 0.4; cursor: not-allowed; }
  .fmt-btn:is([aria-pressed="true"], [aria-checked="true"]) { background: color-mix(in srgb, var(--color-accent) 20%, transparent); color: var(--color-accent-text); }
  @media (hover: hover) { .fmt-btn:not(:disabled):hover { background: color-mix(in srgb, var(--color-accent) 12%, transparent); color: var(--color-text); } }
  .fmt-limpar { padding-inline: var(--space-2); }
  .fmt-fonte { position: relative; display: inline-flex; align-items: center; }
  .fmt-fonte select {
    appearance: none; min-inline-size: 10rem; block-size: 2.25rem; padding: 0 2rem 0 var(--space-3);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-bg); color: var(--color-text); font-size: var(--text-sm); font-weight: 600; cursor: pointer;
  }
  .fmt-fonte select option { background: var(--color-surface); color: var(--color-text); }
  .fmt-seta { position: absolute; inset-inline-end: var(--space-2); inline-size: 0.95rem; pointer-events: none; color: var(--color-text-muted); }
  .fmt-px {
    inline-size: 3rem; block-size: 2.25rem; border: var(--line); border-radius: var(--radius-sm); background: var(--color-bg);
    color: var(--color-text); font: 600 var(--text-sm) / 1 var(--font-mono); text-align: center; -moz-appearance: textfield;
  }
  .fmt-px::-webkit-inner-spin-button, .fmt-px::-webkit-outer-spin-button { appearance: none; margin: 0; }
  .fmt-px:focus { outline: none; border-color: var(--color-accent); }
  .fmt-seg { display: inline-flex; margin-inline-start: var(--space-1); border: var(--line); border-radius: var(--radius-sm); overflow: hidden; }
  .fmt-seg button { inline-size: 2rem; block-size: 2.25rem; color: var(--color-text-muted); font: 700 var(--text-xs) / 1 var(--font-mono); }
  .fmt-seg button + button { border-inline-start: var(--line); }
  .fmt-seg button[aria-checked="true"] { background: var(--color-accent); color: var(--color-on-accent); }
  .fmt-cor-caixa { position: relative; }
  .fmt-cor { display: inline-grid; grid-auto-flow: row; gap: 1px; }
  .fmt-a { font: 700 var(--text-md) / 1 var(--font-display); }
  .fmt-barra { inline-size: 1.1rem; block-size: 3px; border-radius: 2px; }
  .fmt-cores {
    position: absolute; inset: calc(100% + 6px) auto auto 0; z-index: 30; display: grid; grid-template-columns: repeat(4, 2rem); gap: var(--space-2);
    padding: var(--space-3); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); box-shadow: 0 18px 36px -18px oklch(0% 0 0 / 0.6);
  }
  .fmt-amostra { inline-size: 2rem; aspect-ratio: 1; border: 2px solid transparent; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px oklch(0% 0 0 / 0.25); }
  .fmt-amostra[aria-checked="true"] { border-color: var(--color-text); }
  .fmt-dica { flex-basis: 100%; padding: 0 var(--space-2) var(--space-1); color: var(--color-text-muted); font-size: var(--text-xs); }
  @media (min-width: 90rem) { .fmt-dica { flex-basis: auto; padding: 0 var(--space-2); } }
}
</style>
