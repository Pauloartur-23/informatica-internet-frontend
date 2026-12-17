<script setup lang="ts">
/** Exibição dos blocos didáticos: resumo, objetivos, definição, fórmula, abas, cartões, mapa de ideias etc. */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import type { Bloco } from '@/api/sala'
import { estiloTexto, urlSegura } from '@/composables/blocos'
import { renderMarkdown } from '@/composables/markdown'

const props = defineProps<{ bloco: Bloco }>()
const d = computed(() => props.bloco.dados as Record<string, any>)
const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const estilo = computed(() => estiloTexto(d.value, false))
const md = (t: unknown) => renderMarkdown(String(t ?? ''))
const uid = `b${Math.random().toString(36).slice(2, 8)}`

// Abas
const aba = ref(0)
function teclaAba(e: KeyboardEvent, n: number) {
  if (e.key === 'ArrowRight') aba.value = (aba.value + 1) % n
  else if (e.key === 'ArrowLeft') aba.value = (aba.value - 1 + n) % n
  else return
  e.preventDefault()
  ;(document.getElementById(`${uid}-tab-${aba.value}`) as HTMLElement | null)?.focus()
}

// Resposta escondida
const aberta = ref(false)

// Contagem regressiva
const agora = ref(Date.now())
let relogio: number | undefined
onMounted(() => {
  if (props.bloco.tipo === 'countdown') relogio = window.setInterval(() => (agora.value = Date.now()), 1000)
})
onBeforeUnmount(() => window.clearInterval(relogio))
const falta = computed(() => {
  const alvo = Date.parse(String(d.value.data || ''))
  if (!Number.isFinite(alvo)) return null
  const ms = Math.max(0, alvo - agora.value)
  const s = Math.floor(ms / 1000)
  return { dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), min: Math.floor((s % 3600) / 60), seg: s % 60, fim: ms === 0 }
})
const dataAlvo = computed(() => {
  const t = Date.parse(String(d.value.data || ''))
  return Number.isFinite(t) ? new Date(t).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' }) : ''
})

// Mapa: busca pelo nome do lugar, sem chave de API
const mapa = computed(() => {
  const local = String(d.value.local || '').trim()
  if (!local) return ''
  const z = Math.min(20, Math.max(3, Number(d.value.zoom) || 15))
  return `https://maps.google.com/maps?q=${encodeURIComponent(local)}&z=${z}&output=embed`
})
</script>

<template>
  <!-- Resumo -->
  <section v-if="bloco.tipo === 'summary'" class="x-resumo" :style="estilo">
    <p class="x-rotulo"><AppIcon name="list" /> {{ d.title || 'Em resumo' }}</p>
    <ul role="list"><li v-for="(it, i) in lista<string>(d.items).filter(Boolean)" :key="i">{{ it }}</li></ul>
  </section>

  <!-- Objetivos -->
  <section v-else-if="bloco.tipo === 'objectives'" class="x-objetivos" :style="estilo">
    <p class="x-rotulo"><AppIcon name="target" /> {{ d.title || 'Ao final, você vai saber' }}</p>
    <ol role="list">
      <li v-for="(it, i) in lista<string>(d.items).filter(Boolean)" :key="i"><span class="x-num">{{ String(i + 1).padStart(2, '0') }}</span>{{ it }}</li>
    </ol>
  </section>

  <!-- Definição -->
  <dl v-else-if="bloco.tipo === 'definition'" class="x-def" :style="estilo">
    <dt>
      <span class="x-rotulo">Definição<template v-if="d.classe"> · {{ d.classe }}</template></span>
      <strong>{{ d.termo || 'Termo' }}</strong>
    </dt>
    <dd>
      <p>{{ d.definicao }}</p>
      <p v-if="d.exemplo" class="x-exemplo"><span>Exemplo</span>{{ d.exemplo }}</p>
    </dd>
  </dl>

  <!-- Fórmula -->
  <figure v-else-if="bloco.tipo === 'formula'" class="x-formula">
    <div class="x-expr" role="math" :aria-label="d.expressao">{{ d.expressao || '…' }}</div>
    <figcaption v-if="d.legenda">{{ d.legenda }}</figcaption>
    <dl v-if="lista<{ simbolo: string }>(d.variaveis).some((v) => v.simbolo)" class="x-vars">
      <div v-for="(v, i) in lista<{ simbolo: string; significado: string }>(d.variaveis).filter((x) => x.simbolo)" :key="i">
        <dt>{{ v.simbolo }}</dt><dd>{{ v.significado }}</dd>
      </div>
    </dl>
  </figure>

  <!-- Frase em destaque -->
  <figure v-else-if="bloco.tipo === 'highlight'" class="x-destaque">
    <blockquote :style="estilo">{{ d.content }}</blockquote>
    <figcaption v-if="d.author">— {{ d.author }}</figcaption>
  </figure>

  <!-- Abas -->
  <div v-else-if="bloco.tipo === 'tabs'" class="x-abas">
    <div role="tablist" class="x-abas-lista" :aria-label="'Abas'">
      <button
        v-for="(t, i) in lista<{ title: string }>(d.tabs)" :id="`${uid}-tab-${i}`" :key="i" type="button" role="tab"
        :aria-selected="aba === i" :aria-controls="`${uid}-painel`" :tabindex="aba === i ? 0 : -1"
        @click="aba = i" @keydown="teclaAba($event, lista(d.tabs).length)"
      >{{ t.title || `Aba ${i + 1}` }}</button>
    </div>
    <div :id="`${uid}-painel`" role="tabpanel" class="x-abas-painel prose" :aria-labelledby="`${uid}-tab-${aba}`" v-html="md(lista<{ content: string }>(d.tabs)[aba]?.content)" />
  </div>

  <!-- Colunas -->
  <div v-else-if="bloco.tipo === 'columns'" class="x-colunas" :data-n="lista(d.cols).length" :style="estilo">
    <section v-for="(c, i) in lista<{ title: string; content: string }>(d.cols)" :key="i">
      <h3 v-if="c.title">{{ c.title }}</h3>
      <div class="prose" v-html="md(c.content)" />
    </section>
  </div>

  <!-- Cartões -->
  <ul v-else-if="bloco.tipo === 'cards'" class="x-cartoes" role="list">
    <li v-for="(c, i) in lista<{ title: string; desc: string; url: string; imagem: string }>(d.items)" :key="i">
      <component :is="urlSegura(c.url) ? 'a' : 'div'" class="x-cartao" :href="urlSegura(c.url) || undefined" :target="urlSegura(c.url) ? '_blank' : undefined" rel="noopener">
        <img v-if="urlSegura(c.imagem)" :src="urlSegura(c.imagem)" alt="" loading="lazy" />
        <span class="x-cartao-txt">
          <strong>{{ c.title || `Cartão ${i + 1}` }}</strong>
          <span v-if="c.desc">{{ c.desc }}</span>
        </span>
        <AppIcon v-if="urlSegura(c.url)" name="arrowRight" class="x-seta" />
      </component>
    </li>
  </ul>

  <!-- Números -->
  <dl v-else-if="bloco.tipo === 'stats'" class="x-numeros">
    <div v-for="(n, i) in lista<{ valor: string; rotulo: string }>(d.items)" :key="i">
      <dt>{{ n.valor || '—' }}</dt><dd>{{ n.rotulo }}</dd>
    </div>
  </dl>

  <!-- Perguntas frequentes -->
  <div v-else-if="bloco.tipo === 'faq'" class="x-faq" :style="estilo">
    <details v-for="(f, i) in lista<{ pergunta: string; resposta: string }>(d.items)" :key="i">
      <summary><span class="x-q">P</span>{{ f.pergunta }}<AppIcon name="plus" class="x-mais" /></summary>
      <p><span class="x-q x-r">R</span>{{ f.resposta }}</p>
    </details>
  </div>

  <!-- Resposta escondida -->
  <section v-else-if="bloco.tipo === 'spoiler'" class="x-spoiler">
    <p class="x-rotulo"><AppIcon name="help" /> Pense antes de abrir</p>
    <p class="x-pergunta">{{ d.pergunta }}</p>
    <button type="button" class="x-revelar" :aria-expanded="aberta" @click="aberta = !aberta">
      <AppIcon :name="aberta ? 'eye' : 'lock'" /> {{ aberta ? 'Esconder resposta' : (d.rotulo || 'Ver resposta') }}
    </button>
    <p v-if="aberta" class="x-resposta">{{ d.resposta }}</p>
  </section>

  <!-- Pessoa -->
  <section v-else-if="bloco.tipo === 'person'" class="x-pessoa">
    <img v-if="urlSegura(d.foto)" :src="urlSegura(d.foto)" alt="" class="x-foto" loading="lazy" />
    <span v-else class="x-foto x-foto--vazia" aria-hidden="true">{{ String(d.nome || '?').slice(0, 1) }}</span>
    <div>
      <p class="x-rotulo">{{ d.papel || 'Quem é' }}</p>
      <h3>{{ d.nome || 'Nome' }}</h3>
      <p v-if="d.bio" class="x-bio">{{ d.bio }}</p>
      <a v-if="urlSegura(d.url)" :href="urlSegura(d.url)" target="_blank" rel="noopener" class="x-link">Saiba mais <AppIcon name="arrowRight" /></a>
    </div>
  </section>

  <!-- Mapa de ideias -->
  <div v-else-if="bloco.tipo === 'mindmap'" class="x-mapa-ideias">
    <p class="x-centro">{{ d.centro || 'Tema' }}</p>
    <ul role="list" class="x-ramos">
      <li v-for="(r, i) in lista<{ title: string; items: string[] }>(d.ramos)" :key="i" :style="{ '--i': i }">
        <strong>{{ r.title || `Ramo ${i + 1}` }}</strong>
        <ul role="list"><li v-for="(it, j) in lista<string>(r.items).filter(Boolean)" :key="j">{{ it }}</li></ul>
      </li>
    </ul>
  </div>

  <!-- Contagem regressiva -->
  <section v-else-if="bloco.tipo === 'countdown'" class="x-contagem" aria-live="off">
    <p class="x-rotulo"><AppIcon name="clock" /> {{ d.title || 'Contagem regressiva' }}</p>
    <template v-if="falta">
      <p v-if="falta.fim" class="x-chegou">Chegou o dia.</p>
      <dl v-else class="x-relogio">
        <div><dt>{{ falta.dias }}</dt><dd>dias</dd></div>
        <div><dt>{{ String(falta.horas).padStart(2, '0') }}</dt><dd>horas</dd></div>
        <div><dt>{{ String(falta.min).padStart(2, '0') }}</dt><dd>min</dd></div>
        <div><dt>{{ String(falta.seg).padStart(2, '0') }}</dt><dd>seg</dd></div>
      </dl>
      <p class="x-data">{{ dataAlvo }}</p>
    </template>
    <p v-else class="x-data">Escolha a data no editor.</p>
  </section>

  <!-- Mapa -->
  <figure v-else-if="bloco.tipo === 'map'" class="x-mapa">
    <iframe v-if="mapa" :src="mapa" :title="`Mapa: ${d.local}`" loading="lazy" referrerpolicy="no-referrer-when-downgrade" />
    <div v-else class="x-mapa-vazio"><AppIcon name="pin" /> Informe um lugar no editor.</div>
    <figcaption v-if="d.legenda || d.local"><AppIcon name="pin" /> {{ d.legenda || d.local }}</figcaption>
  </figure>

  <!-- Atividade prática -->
  <section v-else-if="bloco.tipo === 'practice'" class="x-pratica">
    <header>
      <p class="x-rotulo"><AppIcon name="wrench" /> Atividade prática<template v-if="d.tempo"> · {{ d.tempo }}</template></p>
      <h3>{{ d.title || 'Mão na massa' }}</h3>
      <p v-if="d.objetivo" class="x-bio">{{ d.objetivo }}</p>
    </header>
    <div class="x-pratica-grade">
      <div v-if="lista<string>(d.materiais).some(Boolean)">
        <p class="x-sub">Materiais</p>
        <ul role="list" class="x-materiais"><li v-for="(m, i) in lista<string>(d.materiais).filter(Boolean)" :key="i">{{ m }}</li></ul>
      </div>
      <div v-if="lista<string>(d.passos).some(Boolean)">
        <p class="x-sub">Como fazer</p>
        <ol role="list" class="x-passos"><li v-for="(p, i) in lista<string>(d.passos).filter(Boolean)" :key="i"><span>{{ i + 1 }}</span>{{ p }}</li></ol>
      </div>
    </div>
    <p v-if="d.entrega" class="x-entrega"><AppIcon name="send" /> <strong>Entregue:</strong> {{ d.entrega }}</p>
  </section>
</template>

<style scoped>
@layer components {
  .x-rotulo {
    display: inline-flex; align-items: center; gap: var(--space-2); margin: 0;
    color: var(--color-accent-text); font: 600 var(--text-xs) / 1.2 var(--font-mono); text-transform: uppercase; letter-spacing: 0.1em;
  }
  .x-rotulo :deep(svg) { inline-size: 0.95rem; block-size: 0.95rem; }
  .x-sub { margin: 0 0 var(--space-2); color: var(--color-text-muted); font: 600 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; }
  .x-bio { margin: 0; color: var(--color-text-muted); }

  /* Resumo e objetivos */
  .x-resumo, .x-objetivos { display: grid; gap: var(--space-3); padding: var(--space-5, 1.25rem) var(--space-6); border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); }
  .x-resumo ul { display: grid; gap: var(--space-2); margin: 0; padding: 0; }
  .x-resumo li { position: relative; padding-inline-start: var(--space-6); }
  .x-resumo li::before { content: ''; position: absolute; inset-inline-start: 0.2rem; inset-block-start: 0.72em; inline-size: 0.7rem; block-size: 2px; background: var(--color-accent); }
  .x-objetivos ol { display: grid; gap: 0; margin: 0; padding: 0; }
  .x-objetivos li { display: flex; gap: var(--space-4); align-items: baseline; padding-block: var(--space-3); }
  .x-objetivos li + li { border-block-start: var(--line); }
  .x-num { flex: none; color: var(--color-accent-text); font: 600 var(--text-sm) / 1 var(--font-mono); }

  /* Definição */
  .x-def { display: grid; gap: var(--space-3); margin: 0; padding: var(--space-6); border-radius: var(--radius-md); background: var(--color-surface-2); }
  @media (min-width: 48rem) { .x-def { grid-template-columns: minmax(10rem, 0.35fr) 1fr; gap: var(--space-8); } }
  .x-def dt { display: grid; gap: var(--space-2); align-content: start; }
  .x-def dt strong { font: 700 var(--text-xl) / 1.1 var(--font-display); letter-spacing: -0.02em; }
  .x-def dd { display: grid; gap: var(--space-3); margin: 0; font-size: var(--text-md); }
  .x-def dd p { margin: 0; }
  .x-exemplo { display: grid; gap: var(--space-1); padding-inline-start: var(--space-4); border-inline-start: 2px solid var(--color-accent); color: var(--color-text-muted); font-size: var(--text-sm); }
  .x-exemplo span { color: var(--color-text); font-weight: 650; }

  /* Fórmula */
  .x-formula { display: grid; gap: var(--space-4); justify-items: center; margin: 0; padding: var(--space-8) var(--space-6); border: var(--line); border-radius: var(--radius-md); text-align: center; }
  .x-expr { font: 500 clamp(1.5rem, 1rem + 2.5vw, 2.6rem) / 1.2 var(--font-mono); letter-spacing: -0.01em; overflow-wrap: anywhere; }
  .x-formula figcaption { color: var(--color-text-muted); }
  .x-vars { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2) var(--space-6); margin: 0; padding-block-start: var(--space-4); border-block-start: var(--line); inline-size: 100%; }
  .x-vars div { display: flex; gap: var(--space-2); align-items: baseline; }
  .x-vars dt { font: 600 var(--text-md) / 1 var(--font-mono); color: var(--color-accent-text); }
  .x-vars dd { margin: 0; color: var(--color-text-muted); font-size: var(--text-sm); }

  /* Frase em destaque */
  .x-destaque { display: grid; gap: var(--space-3); margin: 0; padding-block: var(--space-6); border-block: 1px solid var(--color-text); }
  .x-destaque blockquote { margin: 0; font: 650 clamp(1.35rem, 1rem + 1.6vw, 2.1rem) / 1.2 var(--font-display); letter-spacing: -0.025em; text-wrap: balance; }
  .x-destaque figcaption { color: var(--color-text-muted); font: 500 var(--text-sm) / 1 var(--font-mono); }

  /* Abas */
  .x-abas { border: var(--line); border-radius: var(--radius-md); overflow: hidden; }
  .x-abas-lista { display: flex; overflow-x: auto; border-block-end: var(--line); background: var(--color-surface); }
  .x-abas-lista button { flex: none; padding: var(--space-3) var(--space-5, 1.25rem); color: var(--color-text-muted); font-weight: 600; font-size: var(--text-sm); border-block-end: 2px solid transparent; margin-block-end: -1px; }
  .x-abas-lista button[aria-selected="true"] { color: var(--color-text); border-block-end-color: var(--color-accent); }
  @media (hover: hover) { .x-abas-lista button:hover { color: var(--color-text); } }
  .x-abas-painel { padding: var(--space-6); }

  /* Colunas */
  .x-colunas { display: grid; gap: var(--space-6); }
  @media (min-width: 44rem) {
    .x-colunas[data-n="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .x-colunas[data-n="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .x-colunas section + section { padding-inline-start: var(--space-6); border-inline-start: var(--line); }
  }
  .x-colunas h3 { margin: 0 0 var(--space-2); font: 650 var(--text-md) / 1.2 var(--font-display); }

  /* Cartões */
  .x-cartoes { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr)); margin: 0; padding: 0; }
  .x-cartao { position: relative; display: grid; block-size: 100%; border: var(--line); border-radius: var(--radius-md); overflow: hidden; color: inherit; text-decoration: none; background: var(--color-surface); }
  .x-cartao img { inline-size: 100%; aspect-ratio: 16 / 9; object-fit: cover; }
  .x-cartao-txt { display: grid; gap: var(--space-1); padding: var(--space-4); align-content: start; }
  .x-cartao-txt span { color: var(--color-text-muted); font-size: var(--text-sm); }
  .x-seta { position: absolute; inset: auto var(--space-3) var(--space-3) auto; color: var(--color-text-muted); }
  a.x-cartao { transition: border-color var(--dur-fast, 0.2s); }
  @media (hover: hover) { a.x-cartao:hover { border-color: var(--color-accent); } a.x-cartao:hover .x-seta { color: var(--color-accent-text); } }

  /* Números */
  .x-numeros { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); margin: 0; border-block: var(--line); }
  .x-numeros div { display: grid; gap: var(--space-1); padding: var(--space-5, 1.25rem) var(--space-4); }
  .x-numeros div + div { border-inline-start: var(--line); }
  .x-numeros dt { font: 700 clamp(1.8rem, 1.2rem + 2vw, 2.8rem) / 1 var(--font-display); letter-spacing: -0.04em; font-variant-numeric: tabular-nums; }
  .x-numeros dd { margin: 0; color: var(--color-text-muted); font-size: var(--text-sm); }

  /* Perguntas frequentes */
  .x-faq { display: grid; }
  .x-faq details { border-block-end: var(--line); }
  .x-faq details:first-child { border-block-start: var(--line); }
  .x-faq summary { display: flex; align-items: center; gap: var(--space-3); padding-block: var(--space-4); font-weight: 600; cursor: pointer; list-style: none; }
  .x-faq summary::-webkit-details-marker { display: none; }
  .x-mais { margin-inline-start: auto; flex: none; transition: rotate var(--dur-fast, 0.2s); }
  .x-faq details[open] .x-mais { rotate: 45deg; }
  .x-faq p { display: flex; gap: var(--space-3); margin: 0; padding-block-end: var(--space-4); color: var(--color-text-muted); white-space: pre-line; }
  .x-q { flex: none; display: grid; place-items: center; inline-size: 1.5rem; block-size: 1.5rem; border-radius: var(--radius-sm); background: var(--color-text); color: var(--color-bg); font: 700 0.7rem / 1 var(--font-mono); }
  .x-q.x-r { background: var(--color-accent); color: var(--color-on-accent); }

  /* Resposta escondida */
  .x-spoiler { display: grid; gap: var(--space-3); justify-items: start; padding: var(--space-6); border: 1px dashed var(--color-line); border-radius: var(--radius-md); }
  .x-pergunta { margin: 0; font-size: var(--text-md); font-weight: 600; white-space: pre-line; }
  .x-revelar { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.5rem; padding: 0 var(--space-4); border: var(--line); border-radius: var(--radius-sm); font-weight: 600; font-size: var(--text-sm); }
  @media (hover: hover) { .x-revelar:hover { border-color: var(--color-accent); } }
  .x-resposta { margin: 0; padding: var(--space-4); inline-size: 100%; border-radius: var(--radius-sm); background: var(--color-surface-2); white-space: pre-line; animation: x-abre var(--dur-base, 0.3s) var(--ease-soft, ease) both; }
  @keyframes x-abre { from { opacity: 0; translate: 0 -0.35rem; } }

  /* Pessoa */
  .x-pessoa { display: grid; grid-template-columns: auto 1fr; gap: var(--space-5, 1.25rem); align-items: start; padding: var(--space-5, 1.25rem); border: var(--line); border-radius: var(--radius-md); }
  .x-pessoa > div { display: grid; gap: var(--space-2); }
  .x-pessoa h3 { margin: 0; font: 700 var(--text-lg) / 1.15 var(--font-display); }
  .x-foto { inline-size: clamp(4rem, 10vw, 6.5rem); aspect-ratio: 1; border-radius: var(--radius-md); object-fit: cover; }
  .x-foto--vazia { display: grid; place-items: center; background: var(--color-surface-2); font: 700 var(--text-xl) / 1 var(--font-display); color: var(--color-text-muted); }
  .x-link { display: inline-flex; align-items: center; gap: var(--space-1); justify-self: start; font-weight: 600; font-size: var(--text-sm); }

  /* Mapa de ideias */
  .x-mapa-ideias { display: grid; gap: var(--space-4); justify-items: center; }
  .x-centro { margin: 0; padding: var(--space-3) var(--space-6); border-radius: var(--radius-sm); background: var(--color-text); color: var(--color-bg); font: 700 var(--text-md) / 1.2 var(--font-display); text-align: center; }
  .x-ramos { position: relative; display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); inline-size: 100%; margin: 0; padding: var(--space-4) 0 0; border-block-start: 2px solid var(--color-line); }
  .x-ramos > li { position: relative; display: grid; gap: var(--space-2); align-content: start; padding: var(--space-4); border: var(--line); border-block-start: 3px solid oklch(66% 0.14 calc(250 + var(--i) * 40)); border-radius: var(--radius-sm); background: var(--color-surface); }
  .x-ramos > li::before { content: ''; position: absolute; inset-block-start: calc(-1 * var(--space-4) - 2px); inset-inline-start: 50%; inline-size: 2px; block-size: var(--space-4); background: var(--color-line); }
  .x-ramos ul { display: grid; gap: var(--space-1); margin: 0; padding: 0; color: var(--color-text-muted); font-size: var(--text-sm); }

  /* Contagem regressiva */
  .x-contagem { display: grid; gap: var(--space-3); justify-items: center; padding: var(--space-6); border: var(--line); border-radius: var(--radius-md); text-align: center; }
  .x-relogio { display: flex; gap: var(--space-2); margin: 0; }
  .x-relogio div { display: grid; gap: var(--space-1); min-inline-size: 4.25rem; padding: var(--space-3); border-radius: var(--radius-sm); background: var(--color-surface-2); }
  .x-relogio dt { font: 700 clamp(1.6rem, 1.2rem + 1.5vw, 2.3rem) / 1 var(--font-mono); font-variant-numeric: tabular-nums; }
  .x-relogio dd { margin: 0; color: var(--color-text-muted); font: 500 var(--text-xs) / 1 var(--font-mono); text-transform: uppercase; }
  .x-data { margin: 0; color: var(--color-text-muted); font-size: var(--text-sm); }
  .x-chegou { margin: 0; font: 700 var(--text-xl) / 1 var(--font-display); }

  /* Mapa */
  .x-mapa { display: grid; gap: var(--space-2); margin: 0; }
  .x-mapa iframe { inline-size: 100%; block-size: clamp(16rem, 40vw, 26rem); border: var(--line); border-radius: var(--radius-md); }
  .x-mapa-vazio { display: flex; align-items: center; justify-content: center; gap: var(--space-2); block-size: 12rem; border: 1px dashed var(--color-line); border-radius: var(--radius-md); color: var(--color-text-muted); }
  .x-mapa figcaption { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-text-muted); font-size: var(--text-sm); }

  /* Atividade prática */
  .x-pratica { display: grid; gap: var(--space-5, 1.25rem); padding: var(--space-6); border: var(--line); border-inline-start: 3px solid var(--color-accent); border-radius: var(--radius-md); }
  .x-pratica header { display: grid; gap: var(--space-2); }
  .x-pratica h3 { margin: 0; font: 700 var(--text-lg) / 1.15 var(--font-display); }
  .x-pratica-grade { display: grid; gap: var(--space-5, 1.25rem); }
  @media (min-width: 44rem) { .x-pratica-grade { grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); } }
  .x-materiais { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: 0; padding: 0; }
  .x-materiais li { padding: var(--space-1) var(--space-3); border: var(--line); border-radius: var(--radius-sm); font-size: var(--text-sm); }
  .x-passos { display: grid; gap: var(--space-2); margin: 0; padding: 0; }
  .x-passos li { display: flex; gap: var(--space-3); align-items: baseline; }
  .x-passos span { flex: none; inline-size: 1.4rem; color: var(--color-accent-text); font: 600 var(--text-sm) / 1 var(--font-mono); }
  .x-entrega { display: flex; align-items: center; gap: var(--space-2); margin: 0; padding-block-start: var(--space-4); border-block-start: var(--line); font-size: var(--text-sm); }

  @media (prefers-reduced-motion: reduce) { .x-resposta { animation: none; } }
}
</style>
