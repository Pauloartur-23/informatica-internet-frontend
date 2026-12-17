<script setup lang="ts">
/** Formulário de um bloco no editor de atividade. Edita `dados` no lugar (o pai guarda o bloco reativo). */
import { computed, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import UiSwitch from '@/components/kit/UiSwitch.vue'
import BlocoEditorExtra from './BlocoEditorExtra.vue'
import type { Bloco } from '@/api/sala'
import { arquivosApi } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { LINGUAGENS, MODOS, TIPOS_DESTAQUE, ehExtra, estiloTexto } from '@/composables/blocos'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ bloco: Bloco; atividadeId?: number }>()
const d = computed(() => props.bloco.dados as Record<string, any>)
const toast = useToast()

function arr<T>(campo: string): T[] {
  if (!Array.isArray(d.value[campo])) d.value[campo] = []
  return d.value[campo] as T[]
}
const add = (campo: string, item: unknown) => arr(campo).push(item)
const del = (campo: string, i: number) => arr(campo).splice(i, 1)

// Upload para imagem, vídeo, arquivo e galeria
const enviando = ref(false)
async function upload(e: Event, aplicar: (url: string, nome: string) => void) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  enviando.value = true
  try {
    const a = await arquivosApi.enviar(f, props.atividadeId ? { atividade: props.atividadeId } : {})
    if (a.url) aplicar(a.url, a.nome)
  } catch (err) {
    toast.show(errorMessage(err), 'error')
  } finally {
    enviando.value = false
  }
}

// Questão
const modo = computed(() => String(d.value.modo ?? 'discursiva'))
function trocarModo(m: string) {
  d.value.modo = m
  if (m === 'multipla_escolha' && !Array.isArray(d.value.alternativas)) d.value.alternativas = [{ texto: '' }, { texto: '' }]
  if (m === 'associacao' && !Array.isArray(d.value.pares)) d.value.pares = [{ a: '', b: '' }, { a: '', b: '' }]
  if (m === 'ordenar' && !Array.isArray(d.value.itens)) d.value.itens = ['', '', '']
  if (m === 'lacunas' && typeof d.value.texto !== 'string') d.value.texto = ''
}
function removerAlternativa(i: number) {
  del('alternativas', i)
  const c = Number(d.value.correta ?? 0)
  if (c === i) d.value.correta = 0
  else if (c > i) d.value.correta = c - 1
}

// Fonte e tamanho (título e parágrafo)
const ehTitulo = computed(() => props.bloco.tipo === 'heading')
const estilo = computed(() => estiloTexto(d.value, ehTitulo.value))

// Comparação
function lado_(l: 'esquerda' | 'direita'): { title: string; items: string[] } {
  if (!d.value[l] || typeof d.value[l] !== 'object') d.value[l] = { title: '', items: [''] }
  if (!Array.isArray(d.value[l].items)) d.value[l].items = []
  return d.value[l]
}

// Tabela
const linhas = computed(() => arr<string[]>('rows'))
const addLinha = () => linhas.value.push(Array.from({ length: linhas.value[0]?.length ?? 2 }, () => ''))
const addColuna = () => linhas.value.forEach((r) => r.push(''))
const delColuna = (j: number) => { if ((linhas.value[0]?.length ?? 0) > 1) linhas.value.forEach((r) => r.splice(j, 1)) }
</script>

<template>
  <div class="ed">
    <!-- Texto -->
    <template v-if="bloco.tipo === 'text' || bloco.tipo === 'heading'">
      <div v-if="ehTitulo" class="linha">
        <select v-model.number="d.level" class="ui-select curto" aria-label="Nível do título">
          <option :value="2">Título de seção</option>
          <option :value="3">Subtítulo</option>
        </select>
      </div>
      <input v-if="ehTitulo" v-model="d.content" class="ui-input titulo" :style="estilo" placeholder="Título da seção" aria-label="Título" />
      <textarea v-else v-model="d.content" class="ui-textarea" :style="estilo" rows="4" placeholder="Escreva o parágrafo…" aria-label="Texto" />
    </template>

    <BlocoEditorExtra v-else-if="ehExtra(bloco.tipo)" :bloco="bloco" :atividade-id="atividadeId" />

    <template v-else-if="bloco.tipo === 'pdf'">
      <div class="linha">
        <input v-model="d.url" class="ui-input" type="url" placeholder="Link do PDF (https://…)" aria-label="Link do PDF" />
        <label class="upload" :aria-busy="enviando">
          <input type="file" class="visually-hidden" accept="application/pdf,.pdf" @change="upload($event, (url, nome) => { d.url = url; if (!d.title) d.title = nome })" />
          <AppIcon name="upload" /> {{ enviando ? 'Enviando…' : 'Enviar PDF' }}
        </label>
      </div>
      <div class="linha">
        <input v-model="d.title" class="ui-input" placeholder="Título do documento" aria-label="Título do documento" />
        <label class="formato-campo px">
          <input v-model.number="d.height" type="number" min="300" max="1400" step="20" class="formato-num" aria-label="Altura em pixels" />
          <span aria-hidden="true">px de altura</span>
        </label>
      </div>
    </template>

    <template v-else-if="bloco.tipo === 'markdown'">
      <textarea v-model="d.content" class="ui-textarea mono" rows="7" placeholder="**negrito**, *itálico*, - listas, [link](https://…)" aria-label="Markdown" />
    </template>

    <template v-else-if="bloco.tipo === 'quote'">
      <textarea v-model="d.content" class="ui-textarea" :style="estilo" rows="3" placeholder="Citação" aria-label="Citação" />
      <input v-model="d.author" class="ui-input" placeholder="Autor (opcional)" aria-label="Autor" />
    </template>

    <!-- Código -->
    <template v-else-if="bloco.tipo === 'code'">
      <select v-model="d.language" class="ui-select curto" aria-label="Linguagem">
        <option v-for="l in LINGUAGENS" :key="l" :value="l">{{ l }}</option>
      </select>
      <textarea v-model="d.content" class="ui-textarea mono" rows="8" spellcheck="false" placeholder="// seu código" aria-label="Código" />
    </template>

    <div v-else-if="bloco.tipo === 'terminal'" class="itens">
      <div v-for="(_, i) in arr<string>('commands')" :key="i" class="linha">
        <span class="prefixo mono" aria-hidden="true">$</span>
        <input v-model="arr<string>('commands')[i]" class="ui-input mono" placeholder="npm run dev" :aria-label="`Comando ${i + 1}`" />
        <UiButton label="Remover comando" icon="x" icon-only variant="ghost" size="sm" @click="del('commands', i)" />
      </div>
      <UiButton label="Comando" icon="plus" variant="ghost" size="sm" @click="add('commands', '')" />
    </div>

    <!-- Mídia -->
    <template v-else-if="bloco.tipo === 'image' || bloco.tipo === 'video' || bloco.tipo === 'file'">
      <div class="linha">
        <input v-model="d.url" class="ui-input" type="url" :placeholder="bloco.tipo === 'video' ? 'Link do YouTube, Vimeo ou do arquivo' : 'https://…'" aria-label="Link" />
        <label class="upload" :aria-busy="enviando">
          <input
            type="file" class="visually-hidden"
            :accept="bloco.tipo === 'image' ? 'image/*' : bloco.tipo === 'video' ? 'video/*' : undefined"
            @change="upload($event, (url, nome) => { d.url = url; if (bloco.tipo === 'file' && !d.label) d.label = nome })"
          />
          <AppIcon name="upload" /> {{ enviando ? 'Enviando…' : 'Enviar' }}
        </label>
      </div>
      <input v-if="bloco.tipo === 'image'" v-model="d.alt" class="ui-input" placeholder="Descrição da imagem (para leitores de tela)" aria-label="Texto alternativo" />
      <input v-if="bloco.tipo === 'image'" v-model="d.caption" class="ui-input" placeholder="Legenda (opcional)" aria-label="Legenda" />
      <input v-if="bloco.tipo === 'video'" v-model="d.title" class="ui-input" placeholder="Título (opcional)" aria-label="Título do vídeo" />
      <template v-if="bloco.tipo === 'file'">
        <input v-model="d.label" class="ui-input" placeholder="Nome do arquivo" aria-label="Nome" />
        <input v-model="d.desc" class="ui-input" placeholder="Descrição (opcional)" aria-label="Descrição" />
      </template>
      <img v-if="bloco.tipo === 'image' && d.url" :src="d.url" alt="" class="previa" />
    </template>

    <div v-else-if="bloco.tipo === 'gallery'" class="itens">
      <div v-for="(img, i) in arr<{ url: string; caption: string }>('images')" :key="i" class="linha">
        <input v-model="img.url" class="ui-input" type="url" placeholder="Link da imagem" :aria-label="`Imagem ${i + 1}`" />
        <input v-model="img.caption" class="ui-input" placeholder="Legenda" :aria-label="`Legenda ${i + 1}`" />
        <label class="upload compacto" title="Enviar imagem">
          <input type="file" accept="image/*" class="visually-hidden" @change="upload($event, (url) => (img.url = url))" />
          <AppIcon name="upload" /><span class="visually-hidden">Enviar imagem</span>
        </label>
        <UiButton label="Remover imagem" icon="x" icon-only variant="ghost" size="sm" @click="del('images', i)" />
      </div>
      <UiButton label="Imagem" icon="plus" variant="ghost" size="sm" @click="add('images', { url: '', caption: '' })" />
    </div>

    <template v-else-if="bloco.tipo === 'embed'">
      <input v-model="d.url" class="ui-input" type="url" placeholder="Link de incorporação (https://…)" aria-label="Link" />
      <div class="linha">
        <input v-model="d.title" class="ui-input" placeholder="Título" aria-label="Título" />
        <input v-model.number="d.height" class="ui-input curto" type="number" min="200" max="900" step="20" aria-label="Altura em pixels" />
      </div>
    </template>

    <!-- Estrutura -->
    <div v-else-if="bloco.tipo === 'list'" class="itens">
      <UiSwitch v-model="d.ordered" label="Numerada" />
      <div v-for="(_, i) in arr<string>('items')" :key="i" class="linha">
        <input v-model="arr<string>('items')[i]" class="ui-input" placeholder="Item" :aria-label="`Item ${i + 1}`" />
        <UiButton label="Remover item" icon="x" icon-only variant="ghost" size="sm" @click="del('items', i)" />
      </div>
      <UiButton label="Item" icon="plus" variant="ghost" size="sm" @click="add('items', '')" />
    </div>

    <div v-else-if="bloco.tipo === 'steps'" class="itens">
      <div v-for="(s, i) in arr<{ title: string; desc: string }>('steps')" :key="i" class="passo">
        <span class="passo-n" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
        <div class="itens">
          <input v-model="s.title" class="ui-input" placeholder="O que fazer" :aria-label="`Passo ${i + 1}`" />
          <input v-model="s.desc" class="ui-input" placeholder="Detalhe (opcional)" :aria-label="`Detalhe do passo ${i + 1}`" />
        </div>
        <UiButton label="Remover passo" icon="x" icon-only variant="ghost" size="sm" @click="del('steps', i)" />
      </div>
      <UiButton label="Passo" icon="plus" variant="ghost" size="sm" @click="add('steps', { title: '', desc: '' })" />
    </div>

    <div v-else-if="bloco.tipo === 'checklist'" class="itens">
      <div v-for="(it, i) in arr<{ text: string }>('items')" :key="i" class="linha">
        <AppIcon name="checkSquare" class="muted" />
        <input v-model="it.text" class="ui-input" placeholder="Item" :aria-label="`Item ${i + 1}`" />
        <UiButton label="Remover item" icon="x" icon-only variant="ghost" size="sm" @click="del('items', i)" />
      </div>
      <UiButton label="Item" icon="plus" variant="ghost" size="sm" @click="add('items', { text: '' })" />
    </div>

    <div v-else-if="bloco.tipo === 'table'" class="itens">
      <UiSwitch v-model="d.hasHeader" label="Primeira linha é cabeçalho" />
      <div class="tabela">
        <table>
          <tr v-if="linhas[0]">
            <td v-for="(_, j) in linhas[0]" :key="j" class="col-acao">
              <UiButton label="Remover coluna" icon="x" icon-only variant="ghost" size="sm" @click="delColuna(j)" />
            </td>
          </tr>
          <tr v-for="(r, i) in linhas" :key="i" :data-head="(d.hasHeader && i === 0) || undefined">
            <td v-for="(_, j) in r" :key="j"><input v-model="r[j]" class="ui-input" :aria-label="`Linha ${i + 1}, coluna ${j + 1}`" /></td>
            <td class="col-acao"><UiButton label="Remover linha" icon="x" icon-only variant="ghost" size="sm" @click="linhas.splice(i, 1)" /></td>
          </tr>
        </table>
      </div>
      <div class="linha">
        <UiButton label="Linha" icon="plus" variant="ghost" size="sm" @click="addLinha" />
        <UiButton label="Coluna" icon="plus" variant="ghost" size="sm" @click="addColuna" />
      </div>
    </div>

    <div v-else-if="bloco.tipo === 'accordion'" class="itens">
      <div v-for="(it, i) in arr<{ title: string; content: string }>('items')" :key="i" class="cartao">
        <div class="linha">
          <input v-model="it.title" class="ui-input" placeholder="Pergunta ou título" :aria-label="`Título ${i + 1}`" />
          <UiButton label="Remover item" icon="x" icon-only variant="ghost" size="sm" @click="del('items', i)" />
        </div>
        <textarea v-model="it.content" class="ui-textarea" rows="2" placeholder="Conteúdo" :aria-label="`Conteúdo ${i + 1}`" />
      </div>
      <UiButton label="Item" icon="plus" variant="ghost" size="sm" @click="add('items', { title: '', content: '' })" />
    </div>

    <p v-else-if="bloco.tipo === 'divider'" class="muted">Uma linha para separar partes do conteúdo.</p>

    <!-- Interativo -->
    <template v-else-if="bloco.tipo === 'alert'">
      <div class="chips" role="radiogroup" aria-label="Tipo de destaque">
        <button
          v-for="t in TIPOS_DESTAQUE" :key="t.id" type="button" role="radio" class="chip"
          :aria-checked="d.tipo === t.id" :data-tipo="t.id" @click="d.tipo = t.id"
        >
          <AppIcon :name="t.icone" /> {{ t.nome }}
        </button>
      </div>
      <textarea v-model="d.content" class="ui-textarea" :style="estilo" rows="3" placeholder="O que o aluno precisa saber" aria-label="Texto do destaque" />
    </template>

    <template v-else-if="bloco.tipo === 'link'">
      <input v-model="d.url" class="ui-input" type="url" placeholder="https://…" aria-label="Link" />
      <input v-model="d.label" class="ui-input" placeholder="Texto do link" aria-label="Texto" />
      <input v-model="d.desc" class="ui-input" placeholder="Descrição (opcional)" aria-label="Descrição" />
    </template>

    <div v-else-if="bloco.tipo === 'links'" class="itens">
      <div v-for="(l, i) in arr<{ title: string; url: string; desc: string }>('links')" :key="i" class="cartao">
        <div class="linha">
          <input v-model="l.title" class="ui-input" placeholder="Título" :aria-label="`Título ${i + 1}`" />
          <UiButton label="Remover link" icon="x" icon-only variant="ghost" size="sm" @click="del('links', i)" />
        </div>
        <input v-model="l.url" class="ui-input" type="url" placeholder="https://…" :aria-label="`Link ${i + 1}`" />
      </div>
      <UiButton label="Link" icon="plus" variant="ghost" size="sm" @click="add('links', { title: '', url: '', desc: '' })" />
    </div>


    <!-- Novos -->
    <template v-else-if="bloco.tipo === 'audio'">
      <div class="linha">
        <input v-model="d.url" class="ui-input" type="url" placeholder="Link do áudio (mp3, ogg…)" aria-label="Link do áudio" />
        <label class="upload" :aria-busy="enviando">
          <input type="file" class="visually-hidden" accept="audio/*" @change="upload($event, (url, nome) => { d.url = url; if (!d.title) d.title = nome })" />
          <AppIcon name="upload" /> {{ enviando ? 'Enviando…' : 'Enviar áudio' }}
        </label>
      </div>
      <input v-model="d.title" class="ui-input" placeholder="Título (opcional)" aria-label="Título do áudio" />
    </template>

    <template v-else-if="bloco.tipo === 'image_text'">
      <div class="linha">
        <input v-model="d.url" class="ui-input" type="url" placeholder="Link da imagem" aria-label="Link da imagem" />
        <label class="upload" :aria-busy="enviando">
          <input type="file" class="visually-hidden" accept="image/*" @change="upload($event, (url) => (d.url = url))" />
          <AppIcon name="upload" /> {{ enviando ? 'Enviando…' : 'Enviar imagem' }}
        </label>
      </div>
      <div class="chips" role="radiogroup" aria-label="Lado da imagem">
        <button v-for="l in [{ id: 'esquerda', nome: 'Imagem à esquerda' }, { id: 'direita', nome: 'Imagem à direita' }]" :key="l.id" type="button" role="radio" class="chip" :aria-checked="(d.lado ?? 'esquerda') === l.id" @click="d.lado = l.id">{{ l.nome }}</button>
      </div>
      <input v-model="d.title" class="ui-input" placeholder="Título (opcional)" aria-label="Título" />
      <textarea v-model="d.content" class="ui-textarea" :style="estilo" rows="4" placeholder="Texto ao lado da imagem" aria-label="Texto" />
      <input v-model="d.alt" class="ui-input" placeholder="Descrição da imagem (para leitores de tela)" aria-label="Texto alternativo" />
    </template>

    <div v-else-if="bloco.tipo === 'flashcards'" class="itens">
      <div v-for="(c, i) in arr<{ frente: string; verso: string }>('cards')" :key="i" class="cartao duas">
        <textarea v-model="c.frente" class="ui-textarea" rows="2" :placeholder="`Frente do cartão ${i + 1} (pergunta)`" :aria-label="`Frente ${i + 1}`" />
        <textarea v-model="c.verso" class="ui-textarea" rows="2" placeholder="Verso (resposta)" :aria-label="`Verso ${i + 1}`" />
        <UiButton label="Remover cartão" icon="x" icon-only variant="ghost" size="sm" @click="del('cards', i)" />
      </div>
      <UiButton label="Cartão" icon="plus" variant="ghost" size="sm" @click="add('cards', { frente: '', verso: '' })" />
    </div>

    <div v-else-if="bloco.tipo === 'timeline'" class="itens">
      <div v-for="(it, i) in arr<{ data: string; title: string; desc: string }>('items')" :key="i" class="cartao">
        <div class="linha">
          <input v-model="it.data" class="ui-input curto" placeholder="Data ou etapa" :aria-label="`Data ${i + 1}`" />
          <input v-model="it.title" class="ui-input" placeholder="O que aconteceu" :aria-label="`Acontecimento ${i + 1}`" />
          <UiButton label="Remover item" icon="x" icon-only variant="ghost" size="sm" @click="del('items', i)" />
        </div>
        <input v-model="it.desc" class="ui-input" placeholder="Detalhe (opcional)" :aria-label="`Detalhe ${i + 1}`" />
      </div>
      <UiButton label="Item" icon="plus" variant="ghost" size="sm" @click="add('items', { data: '', title: '', desc: '' })" />
    </div>

    <div v-else-if="bloco.tipo === 'glossary'" class="itens">
      <div v-for="(it, i) in arr<{ termo: string; definicao: string }>('items')" :key="i" class="linha">
        <input v-model="it.termo" class="ui-input curto" placeholder="Termo" :aria-label="`Termo ${i + 1}`" />
        <input v-model="it.definicao" class="ui-input" placeholder="O que significa" :aria-label="`Definição ${i + 1}`" />
        <UiButton label="Remover termo" icon="x" icon-only variant="ghost" size="sm" @click="del('items', i)" />
      </div>
      <UiButton label="Termo" icon="plus" variant="ghost" size="sm" @click="add('items', { termo: '', definicao: '' })" />
    </div>

    <div v-else-if="bloco.tipo === 'compare'" class="comparar">
      <div v-for="lado in (['esquerda', 'direita'] as const)" :key="lado" class="cartao">
        <input v-model="lado_(lado).title" class="ui-input" :placeholder="lado === 'esquerda' ? 'Título do lado A' : 'Título do lado B'" :aria-label="`Título ${lado}`" />
        <div v-for="(_, i) in lado_(lado).items" :key="i" class="linha">
          <input v-model="lado_(lado).items[i]" class="ui-input" placeholder="Item" :aria-label="`Item ${i + 1} ${lado}`" />
          <UiButton label="Remover item" icon="x" icon-only variant="ghost" size="sm" @click="lado_(lado).items.splice(i, 1)" />
        </div>
        <UiButton label="Item" icon="plus" variant="ghost" size="sm" @click="lado_(lado).items.push('')" />
      </div>
    </div>

    <template v-else-if="bloco.tipo === 'button'">
      <input v-model="d.label" class="ui-input" placeholder="Texto do botão (ex.: Abrir o exercício)" aria-label="Texto do botão" />
      <input v-model="d.url" class="ui-input" type="url" placeholder="https://…" aria-label="Link do botão" />
    </template>
    <!-- Questão -->
    <div v-else-if="bloco.tipo === 'question'" class="questao">
      <div class="chips" role="radiogroup" aria-label="Tipo de questão">
        <button v-for="m in MODOS" :key="m.id" type="button" role="radio" class="chip" :aria-checked="modo === m.id" @click="trocarModo(m.id)">
          {{ m.nome }}
        </button>
      </div>
      <textarea v-model="d.enunciado" class="ui-textarea enunciado" rows="3" placeholder="Enunciado da questão" aria-label="Enunciado" />

      <div v-if="modo === 'multipla_escolha'" class="itens" role="radiogroup" aria-label="Alternativa correta">
        <p class="label muted">Marque a alternativa certa</p>
        <div v-for="(alt, i) in arr<{ texto: string; imagem?: string }>('alternativas')" :key="i" class="alternativa" :data-certa="Number(d.correta) === i || undefined">
          <button type="button" role="radio" class="letra" :aria-checked="Number(d.correta) === i" :aria-label="`Alternativa ${String.fromCharCode(65 + i)} é a certa`" @click="d.correta = i">
            <AppIcon v-if="Number(d.correta) === i" name="check" />
            <template v-else>{{ String.fromCharCode(65 + i) }}</template>
          </button>
          <input v-model="alt.texto" class="ui-input" :placeholder="`Alternativa ${String.fromCharCode(65 + i)}`" :aria-label="`Texto da alternativa ${String.fromCharCode(65 + i)}`" />
          <span v-if="alt.imagem" class="alt-img"><img :src="alt.imagem" alt="" /><button type="button" :aria-label="`Tirar imagem da alternativa ${String.fromCharCode(65 + i)}`" @click="delete alt.imagem"><AppIcon name="x" /></button></span>
          <label v-else class="alt-foto" :title="`Pôr imagem na alternativa ${String.fromCharCode(65 + i)}`">
            <input type="file" accept="image/*" class="visually-hidden" @change="upload($event, (url) => (alt.imagem = url))" />
            <AppIcon name="image" /><span class="visually-hidden">Pôr imagem na alternativa {{ String.fromCharCode(65 + i) }}</span>
          </label>
          <UiButton label="Remover alternativa" icon="x" icon-only variant="ghost" size="sm" :disabled="arr('alternativas').length <= 2" @click="removerAlternativa(i)" />
        </div>
        <UiButton v-if="arr('alternativas').length < 8" label="Alternativa" icon="plus" variant="ghost" size="sm" @click="add('alternativas', { texto: '' })" />
      </div>

      <div v-else-if="modo === 'verdadeiro_falso'" class="chips" role="radiogroup" aria-label="Resposta certa">
        <button v-for="v in [true, false]" :key="String(v)" type="button" role="radio" class="chip grande" :aria-checked="d.respostaVf === v" @click="d.respostaVf = v">
          A afirmação é {{ v ? 'verdadeira' : 'falsa' }}
        </button>
      </div>

      <div v-else-if="modo === 'associacao'" class="itens">
        <p class="label muted">Escreva cada par certo. O aluno vê a segunda coluna embaralhada.</p>
        <div v-for="(p, i) in arr<{ a: string; b: string }>('pares')" :key="i" class="linha par">
          <input v-model="p.a" class="ui-input" :placeholder="`Item ${i + 1}`" :aria-label="`Coluna A, item ${i + 1}`" />
          <AppIcon name="arrowRight" class="muted" />
          <input v-model="p.b" class="ui-input" placeholder="Combina com…" :aria-label="`Coluna B, item ${i + 1}`" />
          <UiButton label="Remover par" icon="x" icon-only variant="ghost" size="sm" :disabled="arr('pares').length <= 2" @click="del('pares', i)" />
        </div>
        <UiButton v-if="arr('pares').length < 10" label="Par" icon="plus" variant="ghost" size="sm" @click="add('pares', { a: '', b: '' })" />
      </div>

      <div v-else-if="modo === 'lacunas'" class="itens">
        <p class="label muted">Coloque as respostas entre [[ ]]. Para aceitar mais de uma, separe com |</p>
        <textarea v-model="d.texto" class="ui-textarea" rows="3" placeholder="O laço [[for|para]] repete instruções e o [[if]] toma decisões." aria-label="Texto com lacunas" />
        <p class="muted dica-lacunas">{{ ((d.texto as string) || '').match(/\[\[.+?\]\]/g)?.length ?? 0 }} lacuna(s)</p>
      </div>

      <div v-else-if="modo === 'ordenar'" class="itens">
        <p class="label muted">Escreva os itens na ordem certa. O aluno recebe embaralhado.</p>
        <div v-for="(_, i) in arr<string>('itens')" :key="i" class="linha">
          <span class="passo-n pequeno" aria-hidden="true">{{ i + 1 }}</span>
          <input v-model="arr<string>('itens')[i]" class="ui-input" :placeholder="`Item ${i + 1}`" :aria-label="`Item ${i + 1}`" />
          <UiButton label="Remover item" icon="x" icon-only variant="ghost" size="sm" :disabled="arr('itens').length <= 2" @click="del('itens', i)" />
        </div>
        <UiButton v-if="arr('itens').length < 10" label="Item" icon="plus" variant="ghost" size="sm" @click="add('itens', '')" />
      </div>

      <template v-else-if="modo === 'programacao'">
        <select v-model="d.linguagem" class="ui-select curto" aria-label="Linguagem">
          <option v-for="l in LINGUAGENS" :key="l" :value="l">{{ l }}</option>
        </select>
        <textarea v-model="d.codigoEsperado" class="ui-textarea mono" rows="6" spellcheck="false" placeholder="Solução de referência (só você vê)" aria-label="Solução de referência" />
      </template>

      <textarea v-else v-model="d.respostaEsperada" class="ui-textarea" rows="3" placeholder="Resposta esperada (só você vê, ajuda na correção)" aria-label="Resposta esperada" />

      <div class="linha rodape">
        <label class="pontos">
          <span class="label muted">Pontos</span>
          <input v-model.number="d.pontos" class="ui-input curto" type="number" min="0" step="0.5" />
        </label>
        <input v-model="d.explicacao" class="ui-input" placeholder="Explicação que aparece com o resultado (opcional)" aria-label="Explicação" />
      </div>
      <p class="aviso-gabarito"><AppIcon name="lock" /> Resposta certa, solução e explicação nunca vão para o aluno antes da hora.</p>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .ed, .itens, .questao { display: grid; gap: var(--space-3); }
  .linha { display: flex; align-items: center; gap: var(--space-2); }
  .linha > .ui-input, .linha > .ui-select:not(.curto) { flex: 1; min-inline-size: 0; }
  .curto { inline-size: auto; min-inline-size: 7rem; flex: none; }
  .titulo { font: 700 var(--text-lg) / 1.2 var(--font-display); letter-spacing: -0.02em; block-size: auto; min-block-size: var(--control-h, 2.5rem); }
  .formato { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
  .formato-campo { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.25rem; padding: 0 var(--space-3); border: var(--line); border-radius: var(--radius-sm); color: var(--color-text-muted); font-size: var(--text-xs); }
  .formato-campo:focus-within { border-color: var(--color-accent); }
  .formato-select { border: 0; background: transparent; color: var(--color-text); font: 600 var(--text-sm) / 1 var(--font-text); }
  .formato-campo > .formato-select { padding-inline-end: var(--space-1); }
  .formato > .formato-select { min-block-size: 2.25rem; padding: 0 var(--space-3); border: var(--line); border-radius: var(--radius-sm); }
  .formato-select option { background: var(--color-surface); color: var(--color-text); }
  .formato-num { inline-size: 3.2rem; border: 0; background: transparent; color: var(--color-text); font: 600 var(--text-sm) / 1 var(--font-mono); }
  .formato-num:focus { outline: none; }
  .formato-seg { display: inline-flex; border: var(--line); border-radius: var(--radius-sm); overflow: hidden; }
  .formato-seg button { inline-size: 2.25rem; block-size: 2.25rem; color: var(--color-text-muted); font: 700 var(--text-xs) / 1 var(--font-mono); }
  .formato-seg button + button { border-inline-start: var(--line); }
  .formato-seg button[aria-checked="true"] { background: var(--color-accent); color: var(--color-on-accent); }
  @media (hover: hover) { .formato-seg button:not([aria-checked="true"]):hover { background: color-mix(in srgb, var(--color-accent) 12%, transparent); color: var(--color-text); } }
  .mono { font-family: var(--font-mono); font-size: var(--text-sm); }
  .prefixo { color: var(--color-accent-text); }
  .upload {
    display: inline-flex; align-items: center; gap: var(--space-2); flex: none; block-size: var(--control-h, 2.5rem); padding: 0 var(--space-4);
    border: var(--line); border-radius: var(--radius-sm); font-size: var(--text-sm); font-weight: 600; cursor: pointer;
  }
  .upload.compacto { padding: 0 var(--space-3); }
  .upload:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .previa { max-block-size: 12rem; inline-size: auto; max-inline-size: 100%; border-radius: var(--radius-sm); justify-self: start; }
  .passo { display: grid; grid-template-columns: auto 1fr auto; gap: var(--space-3); align-items: start; }
  .passo-n.pequeno { padding: 0; font-size: var(--text-md); inline-size: 1.5rem; text-align: center; }
  .dica-lacunas { font-size: var(--text-xs); }
  .passo-n { padding-block-start: 0.4rem; font: italic 400 var(--text-xl) / 1 var(--font-serif); color: var(--color-accent-text); }
  .comparar { display: grid; gap: var(--space-3); }
  @media (min-width: 40rem) { .comparar { grid-template-columns: 1fr 1fr; } }
  .cartao.duas { grid-template-columns: 1fr 1fr auto; align-items: start; }
  .cartao { display: grid; gap: var(--space-2); padding: var(--space-3); border: var(--line); border-radius: var(--radius-sm); }
  .tabela { overflow-x: auto; }
  .tabela table { border-collapse: separate; border-spacing: var(--space-1); }
  .tabela td { min-inline-size: 8rem; }
  .tabela .col-acao { min-inline-size: 0; text-align: center; }
  .tabela tr[data-head] .ui-input { font-weight: 700; }
  .chips { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .chip {
    display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.25rem; padding: 0 var(--space-3);
    border: var(--line); border-radius: var(--radius-full); font-size: var(--text-sm); font-weight: 600; color: var(--color-text-muted);
  }
  .chip[aria-checked="true"] { border-color: var(--color-accent); background: color-mix(in oklch, var(--color-accent) 14%, transparent); color: var(--color-text); }
  .chip.grande { min-block-size: 2.75rem; padding: 0 var(--space-4); }
  .enunciado { font-size: var(--text-md); font-weight: 600; }
  .alternativa { display: flex; align-items: center; gap: var(--space-2); }
  .alt-foto { flex: none; display: grid; place-items: center; inline-size: 2.2rem; aspect-ratio: 1; border-radius: var(--radius-sm); color: var(--color-text-muted); cursor: pointer; }
  @media (hover: hover) { .alt-foto:hover { background: var(--color-surface-2); color: var(--color-text); } }
  .alt-foto:focus-within { outline: 2px solid var(--color-focus); }
  .alt-img { position: relative; flex: none; }
  .alt-img img { display: block; inline-size: 3rem; block-size: 2.2rem; object-fit: cover; border-radius: 4px; }
  .alt-img button { position: absolute; inset: -6px -6px auto auto; display: grid; place-items: center; inline-size: 1.1rem; aspect-ratio: 1; border: 0; border-radius: 50%; background: var(--color-text); color: var(--color-bg); font-size: 0.6rem; }
  .alternativa .ui-input { flex: 1; min-inline-size: 0; }
  .alternativa[data-certa] .ui-input { border-color: color-mix(in oklch, var(--color-success) 60%, transparent); }
  .letra {
    display: grid; place-items: center; flex: none; inline-size: 2.25rem; aspect-ratio: 1; border: var(--line); border-radius: 50%;
    font: 600 var(--text-xs) / 1 var(--font-mono); color: var(--color-text-muted);
  }
  .letra[aria-checked="true"] { border-color: var(--color-success); background: var(--color-success); color: var(--color-bg); }
  .rodape { align-items: end; flex-wrap: wrap; }
  .pontos { display: grid; gap: var(--space-1); }
  .pontos .ui-input { inline-size: 6rem; min-inline-size: 0; }
  .aviso-gabarito { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); font-size: var(--text-xs); }
}
</style>
