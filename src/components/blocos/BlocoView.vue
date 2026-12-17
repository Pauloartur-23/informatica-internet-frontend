<script setup lang="ts">
/**
 * Mostra um bloco de conteúdo. Nas questões, pode só exibir, receber a resposta do aluno
 * (v-model) ou mostrar o gabarito e a correção, conforme o que o servidor mandou.
 */
import { computed, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import BlocoViewExtra from './BlocoViewExtra.vue'
import type { Bloco } from '@/api/sala'
import { TIPOS_DESTAQUE, ehExtra, estiloTexto, nomeModo, urlSegura, videoEmbed } from '@/composables/blocos'
import { renderMarkdown } from '@/composables/markdown'

const props = defineProps<{
  bloco: Bloco
  numero?: number
  /** Liga os campos de resposta das questões. */
  respondendo?: boolean
  bloqueado?: boolean
  correcao?: { acertou: boolean | null; pontos: string | null; comentario?: string } | null
}>()
const resposta = defineModel<unknown>('resposta')

const d = computed(() => props.bloco.dados as Record<string, any>)
const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const md = computed(() => renderMarkdown(String(d.value.content ?? '')))
const video = computed(() => videoEmbed(urlSegura(d.value.url)))
const destaque = computed(() => TIPOS_DESTAQUE.find((t) => t.id === d.value.tipo) ?? TIPOS_DESTAQUE[0])
const estilo = computed(() => estiloTexto(d.value, props.bloco.tipo === 'heading'))
const pdf = computed(() => urlSegura(d.value.url))
const nivel = computed(() => (Number(d.value.level) === 3 ? 'h3' : 'h2'))
const marcados = ref<Set<number>>(new Set())
const virados = ref<Set<number>>(new Set())
const virar = (i: number) => {
  const s = new Set(virados.value)
  if (s.has(i)) s.delete(i)
  else s.add(i)
  virados.value = s
}
const alternar = (i: number) => {
  const s = new Set(marcados.value)
  if (s.has(i)) s.delete(i)
  else s.add(i)
  marcados.value = s
}

// Questões
const modo = computed(() => String(d.value.modo ?? 'discursiva'))
const temGabarito = computed(() => 'correta' in d.value || 'respostaVf' in d.value || 'respostaEsperada' in d.value || 'codigoEsperado' in d.value)
const escolhida = (i: number) => resposta.value !== undefined && resposta.value !== null && Number(resposta.value) === i
const estadoAlternativa = (i: number) => {
  if (!temGabarito.value || props.respondendo) return undefined
  if (Number(d.value.correta) === i) return 'certa'
  if (escolhida(i)) return 'errada'
  return undefined
}
const estadoVf = (v: boolean) => {
  if (!temGabarito.value || props.respondendo) return undefined
  if (Boolean(d.value.respostaVf) === v) return 'certa'
  if (resposta.value === v) return 'errada'
  return undefined
}
const letra = (i: number) => String.fromCharCode(65 + i)

// Ligar colunas
const paresGabarito = computed(() => lista<{ a: string; b: string }>(d.value.pares))
const colunaA = computed(() => (paresGabarito.value.length ? paresGabarito.value.map((p) => p.a) : lista<string>(d.value.colunaA)))
const colunaB = computed(() => (d.value.colunaB ? lista<string>(d.value.colunaB) : [...paresGabarito.value.map((p) => p.b)].sort((x, y) => x.localeCompare(y))))
const respostaObj = computed<Record<string, unknown>>(() => (resposta.value && typeof resposta.value === 'object' && !Array.isArray(resposta.value) ? (resposta.value as Record<string, unknown>) : {}))
const definirPar = (i: number, b: string) => { resposta.value = { ...respostaObj.value, [String(i)]: b } }
const normal = (t: unknown) => String(t ?? '').trim().toLowerCase()
const estadoPar = (i: number) => {
  if (!paresGabarito.value.length || props.respondendo || resposta.value === undefined) return undefined
  return normal(respostaObj.value[String(i)]) === normal(paresGabarito.value[i]?.b) ? 'certa' : 'errada'
}

// Lacunas
const respostaLista = computed<unknown[]>(() => (Array.isArray(resposta.value) ? resposta.value : []))
const textoLacunas = computed(() => String(d.value.textoLacunas ?? String(d.value.texto ?? '').replace(/\[\[.+?\]\]/g, '[[]]')))
const partesLacunas = computed(() => textoLacunas.value.split('[[]]'))
const respostasLacunas = computed(() => [...String(d.value.texto ?? '').matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1]!.split('|').join(' / ')))
const definirLacuna = (i: number, v: string) => {
  const nova = [...respostaLista.value]
  while (nova.length < partesLacunas.value.length - 1) nova.push('')
  nova[i] = v
  resposta.value = nova
}

// Ordenar
const itensOrdem = computed<string[]>(() => {
  if (Array.isArray(resposta.value) && resposta.value.length) return resposta.value as string[]
  if (!props.respondendo && Array.isArray(d.value.itens)) return d.value.itens as string[]
  return lista<string>(d.value.itensEmbaralhados)
})
function mover(i: number, delta: number) {
  const nova = [...itensOrdem.value]
  const [item] = nova.splice(i, 1)
  nova.splice(i + delta, 0, item!)
  resposta.value = nova
}
const estadoOrdem = (i: number) => {
  if (props.respondendo || !Array.isArray(d.value.itens) || !Array.isArray(resposta.value)) return undefined
  return normal((resposta.value as string[])[i]) === normal((d.value.itens as string[])[i]) ? 'certa' : 'errada'
}
const pontos = computed(() => Number(d.value.pontos ?? 1))
</script>

<template>
  <!-- Texto -->
  <p v-if="bloco.tipo === 'text'" class="b-text" :style="estilo">{{ d.content }}</p>
  <component :is="nivel" v-else-if="bloco.tipo === 'heading'" :id="bloco.id ? `sec-${bloco.id}` : undefined" class="b-heading" :data-level="nivel" :style="estilo">{{ d.content }}</component>
  <!-- eslint-disable-next-line vue/no-v-html -- renderMarkdown escapa o HTML antes -->
  <BlocoViewExtra v-else-if="ehExtra(bloco.tipo)" :bloco="bloco" />
  <div v-else-if="bloco.tipo === 'markdown'" class="b-md prose" :style="estilo" v-html="md" />
  <figure v-else-if="bloco.tipo === 'quote'" class="b-quote">
    <blockquote :style="estilo">{{ d.content }}</blockquote>
    <figcaption v-if="d.author" class="label">{{ d.author }}</figcaption>
  </figure>

  <!-- Código -->
  <figure v-else-if="bloco.tipo === 'code'" class="b-code">
    <figcaption class="label">{{ d.language || 'código' }}</figcaption>
    <pre><code>{{ d.content }}</code></pre>
  </figure>
  <figure v-else-if="bloco.tipo === 'terminal'" class="b-code b-terminal">
    <figcaption class="label"><span class="dots" aria-hidden="true"><i /><i /><i /></span>terminal</figcaption>
    <pre><code><template v-for="(c, i) in lista<string>(d.commands)" :key="i"><span class="prompt" aria-hidden="true">$ </span>{{ c }}
</template></code></pre>
  </figure>

  <!-- Mídia -->
  <figure v-else-if="bloco.tipo === 'image'" class="b-media">
    <img v-if="urlSegura(d.url)" :src="urlSegura(d.url)" :alt="d.alt || ''" loading="lazy" />
    <div v-else class="vazio"><AppIcon name="image" /> Imagem sem link</div>
    <figcaption v-if="d.caption" class="legenda">{{ d.caption }}</figcaption>
  </figure>
  <div v-else-if="bloco.tipo === 'gallery'" class="b-gallery">
    <figure v-for="(img, i) in lista<{ url: string; caption?: string }>(d.images)" :key="i">
      <img v-if="urlSegura(img.url)" :src="urlSegura(img.url)" :alt="img.caption || ''" loading="lazy" />
      <figcaption v-if="img.caption" class="legenda">{{ img.caption }}</figcaption>
    </figure>
  </div>
  <figure v-else-if="bloco.tipo === 'video'" class="b-media">
    <div v-if="video?.tipo === 'iframe'" class="frame-16x9">
      <iframe :src="video.src" :title="d.title || 'Vídeo'" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen />
    </div>
    <video v-else-if="video" :src="video.src" controls preload="metadata" />
    <div v-else class="vazio"><AppIcon name="play" /> Vídeo sem link</div>
    <figcaption v-if="d.title" class="legenda">{{ d.title }}</figcaption>
  </figure>
  <figure v-else-if="bloco.tipo === 'pdf'" class="b-pdf">
    <figcaption class="b-pdf-cab">
      <span class="b-pdf-ico" aria-hidden="true"><AppIcon name="fileText" /></span>
      <strong>{{ d.title || 'Documento em PDF' }}</strong>
      <a v-if="pdf" :href="pdf" target="_blank" rel="noopener" class="b-pdf-abrir">Abrir em outra aba <AppIcon name="arrowRight" /></a>
    </figcaption>
    <iframe v-if="pdf" :src="pdf" :title="d.title || 'PDF'" :style="{ blockSize: `${Number(d.height) || 640}px` }" loading="lazy" />
    <p v-else class="muted b-pdf-vazio">Nenhum PDF escolhido ainda.</p>
  </figure>
  <a v-else-if="bloco.tipo === 'file'" class="b-file" :href="urlSegura(d.url) || undefined" target="_blank" rel="noopener" download>
    <span class="file-ico" aria-hidden="true"><AppIcon name="download" /></span>
    <span class="file-txt"><strong>{{ d.label || 'Arquivo' }}</strong><span v-if="d.desc" class="muted">{{ d.desc }}</span></span>
    <AppIcon name="arrowDown" class="muted" />
  </a>
  <figure v-else-if="bloco.tipo === 'embed'" class="b-media">
    <iframe
      v-if="urlSegura(d.url)" class="embed" :src="urlSegura(d.url)" :title="d.title || 'Conteúdo incorporado'"
      :style="{ blockSize: `${Math.min(Math.max(Number(d.height) || 420, 200), 900)}px` }"
      loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-forms" referrerpolicy="no-referrer"
    />
    <figcaption v-if="d.title" class="legenda">{{ d.title }}</figcaption>
  </figure>

  <!-- Estrutura -->
  <component :is="d.ordered ? 'ol' : 'ul'" v-else-if="bloco.tipo === 'list'" class="b-list" :style="estilo">
    <li v-for="(it, i) in lista<string>(d.items)" :key="i">{{ it }}</li>
  </component>
  <ol v-else-if="bloco.tipo === 'steps'" class="b-steps" role="list" :style="estilo">
    <li v-for="(s, i) in lista<{ title: string; desc?: string }>(d.steps)" :key="i">
      <span class="step-n" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
      <div><strong>{{ s.title }}</strong><p v-if="s.desc" class="muted">{{ s.desc }}</p></div>
    </li>
  </ol>
  <ul v-else-if="bloco.tipo === 'checklist'" class="b-check" role="list">
    <li v-for="(it, i) in lista<{ text: string }>(d.items)" :key="i">
      <label class="ui-check"><input type="checkbox" :checked="marcados.has(i)" @change="alternar(i)" /> {{ it.text }}</label>
    </li>
  </ul>
  <div v-else-if="bloco.tipo === 'table'" class="b-table">
    <table>
      <thead v-if="d.hasHeader && lista(d.rows).length">
        <tr><th v-for="(c, j) in lista<string[]>(d.rows)[0]" :key="j" scope="col">{{ c }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="(r, i) in lista<string[]>(d.rows).slice(d.hasHeader ? 1 : 0)" :key="i"><td v-for="(c, j) in r" :key="j">{{ c }}</td></tr>
      </tbody>
    </table>
  </div>
  <div v-else-if="bloco.tipo === 'accordion'" class="b-accordion">
    <details v-for="(it, i) in lista<{ title: string; content: string }>(d.items)" :key="i">
      <summary>{{ it.title }}<AppIcon name="chevronDown" class="chev" /></summary>
      <p>{{ it.content }}</p>
    </details>
  </div>
  <hr v-else-if="bloco.tipo === 'divider'" class="b-divider" />

  <!-- Interativo -->
  <aside v-else-if="bloco.tipo === 'alert'" class="b-alert" :data-tipo="destaque.id">
    <AppIcon :name="destaque.icone" class="alert-ico" />
    <div><p class="label">{{ destaque.nome }}</p><p :style="estilo">{{ d.content }}</p></div>
  </aside>
  <a v-else-if="bloco.tipo === 'link'" class="b-link" :href="urlSegura(d.url) || undefined" target="_blank" rel="noopener">
    <span><strong>{{ d.label || d.url }}</strong><span v-if="d.desc" class="muted">{{ d.desc }}</span></span>
    <AppIcon name="arrowRight" />
  </a>
  <ul v-else-if="bloco.tipo === 'links'" class="b-links" role="list">
    <li v-for="(l, i) in lista<{ title: string; url: string; desc?: string }>(d.links)" :key="i">
      <a :href="urlSegura(l.url) || undefined" target="_blank" rel="noopener" class="b-link">
        <span><strong>{{ l.title || l.url }}</strong><span v-if="l.desc" class="muted">{{ l.desc }}</span></span>
        <AppIcon name="arrowRight" />
      </a>
    </li>
  </ul>


  <!-- Novos -->
  <figure v-else-if="bloco.tipo === 'audio'" class="b-audio">
    <span class="b-audio-ico" aria-hidden="true"><AppIcon name="music" /></span>
    <figcaption><strong>{{ d.title || 'Áudio' }}</strong></figcaption>
    <audio v-if="urlSegura(d.url)" :src="urlSegura(d.url)" controls preload="metadata" />
    <p v-else class="muted">Nenhum áudio escolhido ainda.</p>
  </figure>
  <section v-else-if="bloco.tipo === 'image_text'" class="b-imgtxt" :data-lado="d.lado === 'direita' ? 'direita' : 'esquerda'">
    <img v-if="urlSegura(d.url)" :src="urlSegura(d.url)" :alt="d.alt || ''" loading="lazy" />
    <div v-else class="vazio"><AppIcon name="image" /> Sem imagem</div>
    <div class="b-imgtxt-txt" :style="estilo">
      <h3 v-if="d.title">{{ d.title }}</h3>
      <p>{{ d.content }}</p>
    </div>
  </section>
  <div v-else-if="bloco.tipo === 'flashcards'" class="b-cards">
    <button
      v-for="(c, i) in lista<{ frente: string; verso: string }>(d.cards)" :key="i" type="button" class="b-card"
      :data-virado="virados.has(i) || undefined" :aria-pressed="virados.has(i)" @click="virar(i)"
    >
      <span class="b-card-face frente"><span class="label">Cartão {{ i + 1 }}</span><span class="b-card-txt">{{ c.frente || '…' }}</span><span class="b-card-dica">Toque para ver a resposta</span></span>
      <span class="b-card-face verso"><span class="label">Resposta</span><span class="b-card-txt">{{ c.verso || '…' }}</span></span>
    </button>
  </div>
  <ol v-else-if="bloco.tipo === 'timeline'" class="b-timeline" role="list" :style="estilo">
    <li v-for="(it, i) in lista<{ data: string; title: string; desc?: string }>(d.items)" :key="i">
      <span class="b-tl-data">{{ it.data }}</span>
      <div><strong>{{ it.title }}</strong><p v-if="it.desc" class="muted">{{ it.desc }}</p></div>
    </li>
  </ol>
  <dl v-else-if="bloco.tipo === 'glossary'" class="b-glossario" :style="estilo">
    <div v-for="(it, i) in lista<{ termo: string; definicao: string }>(d.items)" :key="i">
      <dt>{{ it.termo }}</dt><dd>{{ it.definicao }}</dd>
    </div>
  </dl>
  <div v-else-if="bloco.tipo === 'compare'" class="b-compare" :style="estilo">
    <section v-for="lado in (['esquerda', 'direita'] as const)" :key="lado" :data-lado="lado">
      <h3>{{ d[lado]?.title || (lado === 'esquerda' ? 'Lado A' : 'Lado B') }}</h3>
      <ul role="list"><li v-for="(it, i) in lista<string>(d[lado]?.items)" :key="i">{{ it }}</li></ul>
    </section>
  </div>
  <a v-else-if="bloco.tipo === 'button'" class="b-botao volume volume--cheio" :href="urlSegura(d.url) || undefined" target="_blank" rel="noopener">
    <span>{{ d.label || 'Abrir' }}</span><AppIcon name="arrowRight" />
  </a>
  <!-- Questão -->
  <section
    v-else-if="bloco.tipo === 'question'" class="b-question"
    :data-resultado="correcao?.acertou === true ? 'certa' : correcao?.acertou === false ? 'errada' : undefined"
    :aria-labelledby="`q-${bloco.id}`"
  >
    <header class="q-head">
      <p class="label">
        <span v-if="numero">Questão {{ numero }}</span>
        <span>{{ nomeModo(modo) }}</span>
        <span>{{ pontos }} {{ pontos === 1 ? 'ponto' : 'pontos' }}</span>
      </p>
      <span v-if="correcao" class="q-nota label">
        <template v-if="correcao.acertou === null && correcao.pontos === null">Aguardando correção</template>
        <template v-else>{{ correcao.pontos ?? 0 }} / {{ pontos }}</template>
      </span>
    </header>
    <p :id="`q-${bloco.id}`" class="q-enunciado">{{ d.enunciado }}</p>

    <fieldset v-if="modo === 'multipla_escolha'" class="q-opcoes" :disabled="!respondendo || bloqueado">
      <legend class="visually-hidden">Alternativas</legend>
      <label v-for="(alt, i) in lista<{ texto: string; imagem?: string }>(d.alternativas)" :key="i" class="q-opcao" :data-estado="estadoAlternativa(i)" :data-marcada="escolhida(i) || undefined" :data-com-imagem="alt.imagem ? '' : undefined">
        <input type="radio" :name="`q-${bloco.id}`" :value="i" :checked="escolhida(i)" @change="resposta = i" />
        <span class="q-letra" aria-hidden="true">{{ letra(i) }}</span>
        <span class="q-alt-conteudo"><img v-if="alt.imagem" :src="alt.imagem" :alt="alt.texto || `Imagem da alternativa ${letra(i)}`" class="q-alt-img" loading="lazy" /><span v-if="alt.texto">{{ alt.texto }}</span></span>
        <AppIcon v-if="estadoAlternativa(i) === 'certa'" name="check" class="q-marca" />
        <AppIcon v-else-if="estadoAlternativa(i) === 'errada'" name="x" class="q-marca" />
      </label>
    </fieldset>

    <fieldset v-else-if="modo === 'verdadeiro_falso'" class="q-vf" :disabled="!respondendo || bloqueado">
      <legend class="visually-hidden">Verdadeiro ou falso</legend>
      <label v-for="v in [true, false]" :key="String(v)" class="q-opcao" :data-estado="estadoVf(v)" :data-marcada="resposta === v || undefined">
        <input type="radio" :name="`q-${bloco.id}`" :checked="resposta === v" @change="resposta = v" />
        <span class="q-letra" aria-hidden="true">{{ v ? 'V' : 'F' }}</span>
        <span>{{ v ? 'Verdadeiro' : 'Falso' }}</span>
      </label>
    </fieldset>

    <!-- Ligar colunas: cada item da coluna A escolhe o par na coluna B -->
    <div v-else-if="modo === 'associacao'" class="q-assoc">
      <div v-for="(a, i) in colunaA" :key="i" class="q-assoc-linha" :data-estado="estadoPar(i)">
        <span class="q-letra" aria-hidden="true">{{ i + 1 }}</span>
        <span class="q-assoc-a">{{ a }}</span>
        <AppIcon name="arrowRight" class="muted" />
        <select
          v-if="respondendo || !temGabarito" class="ui-select" :value="(respostaObj[String(i)] as string) ?? ''" :disabled="!respondendo || bloqueado"
          :aria-label="`Par de ${a}`" @change="definirPar(i, ($event.target as HTMLSelectElement).value)"
        >
          <option value="">Escolha…</option>
          <option v-for="b in colunaB" :key="b" :value="b">{{ b }}</option>
        </select>
        <span v-else class="q-assoc-b">{{ paresGabarito[i]?.b }}<small v-if="respostaObj[String(i)] && respostaObj[String(i)] !== paresGabarito[i]?.b" class="q-sua"> (marcou: {{ respostaObj[String(i)] }})</small></span>
      </div>
    </div>

    <!-- Completar lacunas -->
    <p v-else-if="modo === 'lacunas'" class="q-lacunas">
      <template v-for="(parte, i) in partesLacunas" :key="i">
        <span>{{ parte }}</span>
        <template v-if="i < partesLacunas.length - 1">
          <input
            v-if="respondendo || !temGabarito" class="q-lacuna" :value="(respostaLista[i] as string) ?? ''" :readonly="!respondendo || bloqueado"
            :aria-label="`Lacuna ${i + 1}`" :size="Math.max(6, String(respostaLista[i] ?? '').length + 1)" @input="definirLacuna(i, ($event.target as HTMLInputElement).value)"
          />
          <mark v-else class="q-lacuna-certa">{{ respostasLacunas[i] }}</mark>
        </template>
      </template>
    </p>

    <!-- Ordenar: o aluno sobe e desce os itens -->
    <ol v-else-if="modo === 'ordenar'" class="q-ordenar" role="list">
      <li v-for="(item, i) in itensOrdem" :key="item + i" :data-estado="estadoOrdem(i)">
        <span class="q-letra" aria-hidden="true">{{ i + 1 }}</span>
        <span class="q-ordenar-txt">{{ item }}</span>
        <span v-if="respondendo && !bloqueado" class="q-ordenar-acoes">
          <button type="button" :disabled="i === 0" :aria-label="`Subir ${item}`" @click="mover(i, -1)"><AppIcon name="arrowUp" /></button>
          <button type="button" :disabled="i === itensOrdem.length - 1" :aria-label="`Descer ${item}`" @click="mover(i, 1)"><AppIcon name="arrowDown" /></button>
        </span>
      </li>
    </ol>

    <label v-else class="q-aberta">
      <span class="visually-hidden">Sua resposta</span>
      <textarea
        class="ui-textarea" :class="{ mono: modo === 'programacao' }" :rows="modo === 'programacao' ? 10 : 5"
        :value="typeof resposta === 'string' ? resposta : ''" :readonly="!respondendo || bloqueado"
        :placeholder="respondendo ? (modo === 'programacao' ? `Escreva seu código (${d.linguagem || 'código'})` : 'Escreva sua resposta') : ''"
        spellcheck="false" @input="resposta = ($event.target as HTMLTextAreaElement).value"
      />
    </label>

    <div v-if="!respondendo && (d.respostaEsperada || d.codigoEsperado || d.explicacao)" class="q-gabarito">
      <p class="label">Gabarito</p>
      <p v-if="d.respostaEsperada">{{ d.respostaEsperada }}</p>
      <pre v-if="d.codigoEsperado"><code>{{ d.codigoEsperado }}</code></pre>
      <p v-if="d.explicacao" class="muted">{{ d.explicacao }}</p>
    </div>
    <p v-if="correcao?.comentario" class="q-comentario"><span class="label">Professor</span>{{ correcao.comentario }}</p>
  </section>
</template>

<style scoped>
@layer components {
  .q-comentario { display: grid; gap: 2px; margin-block-start: var(--space-3); padding: var(--space-2) var(--space-3); border-inline-start: 2px solid var(--color-accent); background: color-mix(in srgb, var(--color-accent) 7%, transparent); font-size: var(--text-sm); white-space: pre-line; }
  .q-comentario .label { color: var(--color-accent-text); }
  .b-text { white-space: pre-line; max-inline-size: var(--measure); }
  .b-heading { letter-spacing: -0.035em; line-height: 1.05; margin-block-start: var(--space-4); scroll-margin-block-start: calc(var(--topbar-h, 0px) + var(--space-6)); }
  .b-heading[data-level="h2"] { font-size: var(--text-xl); }
  .b-heading[data-level="h3"] { font-size: var(--text-lg); }
  .b-md { max-inline-size: var(--measure); }
  .b-md :deep(:is(h1, h2, h3, h4)) { letter-spacing: -0.03em; }
  .b-md :deep(> * + *) { margin-block-start: var(--space-3); }
  .b-md :deep(code) { font-family: var(--font-mono); font-size: 0.9em; padding: 0.1em 0.3em; border-radius: var(--radius-sm); background: var(--color-surface-2); }
  .b-md :deep(ul), .b-md :deep(ol) { padding-inline-start: 1.3em; }
  .b-quote { display: grid; gap: var(--space-2); margin: 0; padding-inline-start: var(--space-6); border-inline-start: 2px solid var(--color-accent); }
  .b-quote blockquote { margin: 0; font: italic 400 var(--text-xl) / 1.25 var(--font-serif); }

  .b-code { display: grid; margin: 0; border: var(--line); border-radius: var(--radius-md); overflow: hidden; background: var(--color-surface); }
  .b-code figcaption { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-2) var(--space-4); border-block-end: var(--line); color: var(--color-text-muted); }
  .b-code pre { margin: 0; padding: var(--space-4); overflow-x: auto; font: 400 var(--text-sm) / 1.6 var(--font-mono); tab-size: 2; }
  .b-terminal { background: oklch(14% 0.01 255); color: oklch(92% 0.01 255); }
  .prompt { color: var(--color-accent); user-select: none; }
  .dots { display: inline-flex; gap: 5px; }
  .dots i { inline-size: 9px; aspect-ratio: 1; border-radius: 50%; background: var(--color-line); }

  .b-media { display: grid; gap: var(--space-2); margin: 0; }
  .b-media img, .b-media video { inline-size: 100%; block-size: auto; border-radius: var(--radius-md); background: var(--color-surface); }
  .legenda { color: var(--color-text-muted); font-size: var(--text-sm); }
  .frame-16x9 { aspect-ratio: 16 / 9; border-radius: var(--radius-md); overflow: hidden; background: var(--color-surface); }
  .frame-16x9 iframe, .embed { inline-size: 100%; block-size: 100%; border: 0; }
  .embed { border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); }
  .vazio { display: flex; align-items: center; justify-content: center; gap: var(--space-2); min-block-size: 8rem; border: 1px dashed var(--color-line); border-radius: var(--radius-md); color: var(--color-text-muted); }
  .b-gallery { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); }
  .b-gallery figure { display: grid; gap: var(--space-2); margin: 0; }
  .b-gallery img { inline-size: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius-md); }

  .b-file, .b-link {
    display: flex; align-items: center; gap: var(--space-4); padding: var(--space-4); border: var(--line); border-radius: var(--radius-md);
    color: inherit; text-decoration: none; transition: border-color var(--dur-fast) var(--ease-ui);
  }
  .b-link > span, .file-txt { display: grid; gap: 2px; flex: 1; min-inline-size: 0; }
  @media (hover: hover) { .b-file:hover, .b-link:hover { border-color: var(--color-accent); } }
  .file-ico { display: grid; place-items: center; inline-size: 2.75rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: color-mix(in oklch, var(--color-accent) 18%, transparent); color: var(--color-accent-text); }
  .b-links { display: grid; gap: var(--space-2); }

  .b-list { display: grid; gap: var(--space-2); padding-inline-start: 1.6em; max-inline-size: var(--measure); list-style: disc; }
  ol.b-list { list-style: decimal; }
  .b-list li { padding-inline-start: 0.3em; }
  .b-list li::marker { color: var(--color-accent); font-weight: 700; }
  .b-pdf { display: grid; overflow: hidden; border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .b-pdf-cab { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); border-block-end: var(--line); }
  .b-pdf-cab strong { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .b-pdf-ico { display: grid; place-items: center; inline-size: 2.25rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: color-mix(in srgb, var(--color-accent) 16%, transparent); color: var(--color-accent-text); }
  .b-pdf-abrir { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-accent-text); font-size: var(--text-sm); font-weight: 600; }
  .b-pdf iframe { inline-size: 100%; border: 0; background: #fff; }
  .b-pdf-vazio { padding: var(--space-6); }
  .b-steps { display: grid; gap: 0; counter-reset: none; }
  .b-steps li { display: grid; grid-template-columns: auto 1fr; gap: var(--space-4); padding-block: var(--space-4); border-block-start: var(--line); }
  .b-steps li:last-child { border-block-end: var(--line); }
  .step-n { font: italic 400 var(--text-xl) / 1 var(--font-serif); color: var(--color-accent-text); }
  .b-check { display: grid; gap: var(--space-2); }
  .b-table { overflow-x: auto; border: var(--line); border-radius: var(--radius-md); }
  .b-table table { inline-size: 100%; border-collapse: collapse; font-size: var(--text-sm); }
  .b-table :is(th, td) { padding: var(--space-2) var(--space-4); border-block-end: var(--line); text-align: start; }
  .b-table th { background: var(--color-surface); font-weight: 600; }
  .b-table tr:last-child td { border-block-end: 0; }
  .b-accordion { display: grid; border: var(--line); border-radius: var(--radius-md); }
  .b-accordion details + details { border-block-start: var(--line); }
  .b-accordion summary { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); padding: var(--space-4); font-weight: 600; cursor: pointer; list-style: none; }
  .b-accordion summary::-webkit-details-marker { display: none; }
  .b-accordion details[open] .chev { rotate: 180deg; }
  .chev { transition: rotate var(--dur-fast) var(--ease-ui); }
  .b-accordion p { padding: 0 var(--space-4) var(--space-4); color: var(--color-text-muted); white-space: pre-line; }
  .b-divider { border: 0; border-block-start: var(--line); margin-block: var(--space-4); }

  .b-alert { --c: var(--color-info, var(--color-accent-text)); display: grid; grid-template-columns: auto 1fr; gap: var(--space-4); padding: var(--space-4) var(--space-6); border-inline-start: 3px solid var(--c); border-radius: var(--radius-sm); background: color-mix(in oklch, var(--c) 10%, transparent); }
  .b-alert[data-tipo="dica"] { --c: var(--color-accent-text); }
  .b-alert[data-tipo="atencao"] { --c: var(--color-warning, oklch(80% 0.15 75)); }
  .b-alert[data-tipo="erro"] { --c: var(--color-danger); }
  .b-alert .label { color: var(--c); margin-block-end: var(--space-1); }
  .b-alert p:last-child { white-space: pre-line; }
  .alert-ico { color: var(--c); margin-block-start: 2px; }

  .b-audio { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: var(--space-2) var(--space-4); margin: 0; padding: var(--space-4); border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); }
  .b-audio-ico { grid-row: span 2; display: grid; place-items: center; inline-size: 3rem; aspect-ratio: 1; border-radius: var(--radius-sm); background: linear-gradient(135deg, oklch(62% 0.17 255), oklch(52% 0.18 290)); color: #fff; }
  .b-audio audio { inline-size: 100%; block-size: 2.5rem; }
  .b-imgtxt { display: grid; gap: var(--space-6); align-items: center; }
  .b-imgtxt img { inline-size: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius-sm); }
  .b-imgtxt-txt { display: grid; gap: var(--space-2); }
  .b-imgtxt-txt h3 { font-size: var(--text-lg); letter-spacing: -0.02em; }
  .b-imgtxt-txt p { white-space: pre-line; color: var(--color-text-muted); }
  @media (min-width: 40rem) {
    .b-imgtxt { grid-template-columns: 1fr 1fr; }
    .b-imgtxt[data-lado="direita"] > :first-child { order: 2; }
  }
  .b-cards { display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr)); }
  .b-card { display: grid; min-block-size: 10rem; padding: 0; border: 0; background: none; perspective: 900px; text-align: start; cursor: pointer; }
  .b-card-face {
    grid-area: 1 / 1; display: grid; align-content: space-between; gap: var(--space-2); padding: var(--space-4);
    border: var(--line); border-radius: var(--radius-sm); background: var(--color-surface); backface-visibility: hidden;
    transition: rotate 0.5s var(--ease-soft);
  }
  .b-card-face.verso { rotate: y 180deg; background: color-mix(in oklch, var(--color-accent) 14%, var(--color-surface)); border-color: color-mix(in oklch, var(--color-accent) 50%, transparent); }
  .b-card[data-virado] .frente { rotate: y -180deg; }
  .b-card[data-virado] .verso { rotate: y 0deg; }
  .b-card .label { color: var(--color-accent-text); }
  .b-card-txt { font-weight: 600; font-size: var(--text-md); white-space: pre-line; }
  .b-card-dica { color: var(--color-text-muted); font-size: var(--text-xs); }
  .b-card:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; border-radius: var(--radius-sm); }
  .b-timeline { display: grid; gap: 0; padding-inline-start: var(--space-4); border-inline-start: 2px solid color-mix(in oklch, var(--color-accent) 40%, transparent); }
  .b-timeline li { position: relative; display: grid; gap: var(--space-1); padding: var(--space-2) 0 var(--space-4) var(--space-4); }
  .b-timeline li::before { content: ""; position: absolute; inset: 0.85rem auto auto calc(var(--space-4) * -1 - 7px); inline-size: 12px; aspect-ratio: 1; border-radius: 50%; background: var(--color-accent); box-shadow: 0 0 0 4px var(--color-bg); }
  .b-tl-data { color: var(--color-accent-text); font: 600 var(--text-xs) / 1.3 var(--font-mono); letter-spacing: var(--tracking-label); text-transform: uppercase; }
  .b-glossario { display: grid; margin: 0; border: var(--line); border-radius: var(--radius-sm); }
  .b-glossario > div { display: grid; gap: var(--space-1); padding: var(--space-3) var(--space-4); }
  .b-glossario > div + div { border-block-start: var(--line); }
  .b-glossario dt { font-weight: 700; }
  .b-glossario dd { margin: 0; color: var(--color-text-muted); }
  @media (min-width: 40rem) { .b-glossario > div { grid-template-columns: 12rem 1fr; gap: var(--space-4); } }
  .b-compare { display: grid; gap: var(--space-3); }
  @media (min-width: 40rem) { .b-compare { grid-template-columns: 1fr 1fr; } }
  .b-compare section { display: grid; align-content: start; gap: var(--space-3); padding: var(--space-4); border: var(--line); border-block-start: 4px solid var(--c); border-radius: var(--radius-sm); background: var(--color-surface); }
  .b-compare [data-lado="esquerda"] { --c: oklch(66% 0.16 255); }
  .b-compare [data-lado="direita"] { --c: oklch(72% 0.16 55); }
  .b-compare h3 { font-size: var(--text-md); }
  .b-compare ul { display: grid; gap: var(--space-2); }
  .b-compare li { display: flex; gap: var(--space-2); }
  .b-compare li::before { content: ""; flex: none; align-self: flex-start; inline-size: 7px; block-size: 7px; margin-block-start: 0.55em; border-radius: 50%; background: var(--c); }
  .b-botao { display: inline-flex; align-items: center; justify-self: start; gap: var(--space-2); min-block-size: 3rem; padding: 0 var(--space-6); border-radius: var(--radius-sm); font-weight: 700; text-decoration: none; }

  .b-question { display: grid; gap: var(--space-4); padding: var(--space-6); border: var(--line); border-radius: var(--radius-lg); background: var(--color-surface); }
  .b-question[data-resultado="certa"] { border-color: color-mix(in oklch, var(--color-success) 60%, transparent); }
  .b-question[data-resultado="errada"] { border-color: color-mix(in oklch, var(--color-danger) 60%, transparent); }
  .q-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .q-head .label { display: flex; flex-wrap: wrap; gap: 0 var(--space-3); color: var(--color-text-muted); }
  .q-head .label span:first-child { color: var(--color-accent-text); }
  .q-nota { padding: 0.25rem 0.6rem; border: var(--line); border-radius: var(--radius-full); }
  .q-enunciado { font-size: var(--text-lg); font-weight: 600; letter-spacing: -0.01em; white-space: pre-line; }
  .q-opcoes, .q-vf { display: grid; gap: var(--space-2); margin: 0; padding: 0; border: 0; min-inline-size: 0; }
  .q-vf { grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); }
  .q-alt-conteudo { display: grid; gap: var(--space-2); min-inline-size: 0; }
  .q-alt-img { display: block; max-inline-size: min(100%, 18rem); max-block-size: 12rem; object-fit: contain; border-radius: 6px; background: var(--color-surface-2); }
  .q-opcao {
    position: relative; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: var(--space-3);
    min-block-size: 3.25rem; padding: var(--space-2) var(--space-4); border: var(--line); border-radius: var(--radius-md); background: var(--color-bg);
    cursor: pointer; transition: border-color var(--dur-fast) var(--ease-ui), background-color var(--dur-fast) var(--ease-ui);
  }
  .q-opcao input { position: absolute; opacity: 0; pointer-events: none; }
  fieldset:disabled .q-opcao { cursor: default; }
  @media (hover: hover) { fieldset:not(:disabled) .q-opcao:hover { border-color: color-mix(in oklch, var(--color-accent) 60%, transparent); } }
  .q-opcao:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .q-letra { display: grid; place-items: center; inline-size: 1.9rem; aspect-ratio: 1; border: var(--line); border-radius: 50%; font: 600 var(--text-xs) / 1 var(--font-mono); }
  .q-opcao[data-marcada] { border-color: var(--color-accent); background: color-mix(in oklch, var(--color-accent) 10%, var(--color-bg)); }
  .q-opcao[data-marcada] .q-letra { border-color: var(--color-accent); background: var(--color-accent); color: var(--color-on-accent); }
  .q-opcao[data-estado="certa"] { border-color: var(--color-success); background: color-mix(in oklch, var(--color-success) 12%, var(--color-bg)); }
  .q-opcao[data-estado="errada"] { border-color: var(--color-danger); background: color-mix(in oklch, var(--color-danger) 10%, var(--color-bg)); }
  .q-opcao[data-estado="certa"] .q-marca { color: var(--color-success); }
  .q-opcao[data-estado="errada"] .q-marca { color: var(--color-danger); }
  .q-assoc, .q-ordenar { display: grid; gap: var(--space-2); }
  .q-assoc-linha, .q-ordenar li {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: var(--space-3);
    padding: var(--space-2) var(--space-3); border: var(--line); border-radius: var(--radius-md); background: var(--color-bg);
  }
  .q-ordenar li { grid-template-columns: auto minmax(0, 1fr) auto; }
  .q-assoc-a, .q-ordenar-txt { font-weight: 600; }
  .q-sua { color: var(--color-danger); font-weight: 400; }
  :is(.q-assoc-linha, .q-ordenar li)[data-estado="certa"] { border-color: var(--color-success); }
  :is(.q-assoc-linha, .q-ordenar li)[data-estado="errada"] { border-color: var(--color-danger); }
  .q-ordenar-acoes { display: flex; gap: 2px; }
  .q-ordenar-acoes button { display: grid; place-items: center; inline-size: 2.25rem; aspect-ratio: 1; border-radius: var(--radius-sm); color: var(--color-text-muted); }
  .q-ordenar-acoes button:disabled { opacity: 0.3; }
  @media (hover: hover) { .q-ordenar-acoes button:not(:disabled):hover { background: color-mix(in srgb, var(--color-accent) 14%, transparent); color: var(--color-accent-text); } }
  .q-lacunas { line-height: 2.4; font-size: var(--text-md); }
  .q-lacuna { margin-inline: 0.25em; padding: 0.2em 0.5em; border: 0; border-block-end: 2px solid var(--color-accent); border-radius: var(--radius-sm) var(--radius-sm) 0 0; background: color-mix(in srgb, var(--color-accent) 10%, transparent); color: var(--color-text); font: inherit; font-weight: 600; }
  .q-lacuna:focus { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .q-lacuna-certa { margin-inline: 0.2em; padding: 0.1em 0.45em; border-radius: var(--radius-sm); background: color-mix(in oklch, var(--color-accent) 20%, transparent); color: var(--color-text); font-weight: 600; }
  @media (max-width: 40rem) { .q-assoc-linha { grid-template-columns: auto minmax(0, 1fr); } .q-assoc-linha > :nth-child(3) { display: none; } .q-assoc-linha > :last-child { grid-column: 1 / -1; } }

  .q-aberta { display: grid; }
  .mono { font-family: var(--font-mono); font-size: var(--text-sm); }
  .q-gabarito { display: grid; gap: var(--space-2); padding: var(--space-4); border: 1px dashed color-mix(in oklch, var(--color-accent) 50%, transparent); border-radius: var(--radius-md); }
  .q-gabarito .label { color: var(--color-accent-text); }
  .q-gabarito pre { margin: 0; overflow-x: auto; font: 400 var(--text-sm) / 1.6 var(--font-mono); }
}
</style>
