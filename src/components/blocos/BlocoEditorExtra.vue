<script setup lang="ts">
/** Formulário dos blocos didáticos (resumo, definição, fórmula, abas, mapa de ideias…). Edita `dados` no lugar. */
import { computed, ref } from 'vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import UiButton from '@/components/kit/UiButton.vue'
import type { Bloco } from '@/api/sala'
import { arquivosApi } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ bloco: Bloco; atividadeId?: number }>()
const d = computed(() => props.bloco.dados as Record<string, any>)
const toast = useToast()

function arr<T>(campo: string, alvo: Record<string, any> = d.value): T[] {
  if (!Array.isArray(alvo[campo])) alvo[campo] = []
  return alvo[campo] as T[]
}

const enviando = ref(false)
async function upload(e: Event, aplicar: (url: string) => void) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  enviando.value = true
  try {
    const a = await arquivosApi.enviar(f, props.atividadeId ? { atividade: props.atividadeId } : {})
    if (a.url) aplicar(a.url)
  } catch (err) {
    toast.show(errorMessage(err), 'error')
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="ed">
    <!-- Resumo e objetivos: um título e uma lista curta -->
    <template v-if="bloco.tipo === 'summary' || bloco.tipo === 'objectives'">
      <input v-model="d.title" class="ui-input forte" :placeholder="bloco.tipo === 'summary' ? 'Em resumo' : 'Ao final, você vai saber'" aria-label="Título do bloco" />
      <div v-for="(_, i) in arr<string>('items')" :key="i" class="linha">
        <span class="marca" aria-hidden="true">{{ bloco.tipo === 'objectives' ? String(i + 1).padStart(2, '0') : '—' }}</span>
        <input v-model="arr<string>('items')[i]" class="ui-input" :placeholder="bloco.tipo === 'summary' ? 'Ponto principal' : 'Ex.: Explicar o que é uma variável'" :aria-label="`Item ${i + 1}`" />
        <UiButton label="Remover item" icon="x" icon-only variant="ghost" size="sm" @click="arr('items').splice(i, 1)" />
      </div>
      <UiButton label="Item" icon="plus" variant="ghost" size="sm" @click="arr('items').push('')" />
    </template>

    <template v-else-if="bloco.tipo === 'definition'">
      <div class="linha">
        <input v-model="d.termo" class="ui-input forte" placeholder="Termo (ex.: Algoritmo)" aria-label="Termo" />
        <input v-model="d.classe" class="ui-input curto" placeholder="Área (opcional)" aria-label="Área ou classe" />
      </div>
      <textarea v-model="d.definicao" class="ui-textarea" rows="3" placeholder="O que é, em uma ou duas frases" aria-label="Definição" />
      <input v-model="d.exemplo" class="ui-input" placeholder="Exemplo (opcional)" aria-label="Exemplo" />
    </template>

    <template v-else-if="bloco.tipo === 'formula'">
      <input v-model="d.expressao" class="ui-input formula" placeholder="Ex.: a² + b² = c²" aria-label="Fórmula" />
      <input v-model="d.legenda" class="ui-input" placeholder="Nome ou explicação (ex.: Teorema de Pitágoras)" aria-label="Legenda" />
      <p class="dica">O que cada símbolo significa</p>
      <div v-for="(v, i) in arr<{ simbolo: string; significado: string }>('variaveis')" :key="i" class="linha">
        <input v-model="v.simbolo" class="ui-input simbolo" placeholder="a" :aria-label="`Símbolo ${i + 1}`" />
        <input v-model="v.significado" class="ui-input" placeholder="cateto" :aria-label="`Significado ${i + 1}`" />
        <UiButton label="Remover símbolo" icon="x" icon-only variant="ghost" size="sm" @click="arr('variaveis').splice(i, 1)" />
      </div>
      <UiButton label="Símbolo" icon="plus" variant="ghost" size="sm" @click="arr('variaveis').push({ simbolo: '', significado: '' })" />
    </template>

    <template v-else-if="bloco.tipo === 'highlight'">
      <textarea v-model="d.content" class="ui-textarea forte" rows="3" placeholder="A ideia que ninguém pode esquecer" aria-label="Frase" />
      <input v-model="d.author" class="ui-input" placeholder="Quem disse (opcional)" aria-label="Autor" />
    </template>

    <template v-else-if="bloco.tipo === 'tabs' || bloco.tipo === 'columns'">
      <div class="grade" :data-n="arr(bloco.tipo === 'tabs' ? 'tabs' : 'cols').length">
        <div v-for="(t, i) in arr<{ title: string; content: string }>(bloco.tipo === 'tabs' ? 'tabs' : 'cols')" :key="i" class="cartao">
          <div class="linha">
            <input v-model="t.title" class="ui-input forte" :placeholder="bloco.tipo === 'tabs' ? `Nome da aba ${i + 1}` : `Título da coluna ${i + 1} (opcional)`" :aria-label="`Título ${i + 1}`" />
            <UiButton label="Remover" icon="x" icon-only variant="ghost" size="sm" @click="arr(bloco.tipo === 'tabs' ? 'tabs' : 'cols').splice(i, 1)" />
          </div>
          <textarea v-model="t.content" class="ui-textarea" rows="4" placeholder="Conteúdo (aceita **negrito** e listas com -)" :aria-label="`Conteúdo ${i + 1}`" />
        </div>
      </div>
      <UiButton
        v-if="bloco.tipo === 'tabs' || arr('cols').length < 3"
        :label="bloco.tipo === 'tabs' ? 'Aba' : 'Coluna'" icon="plus" variant="ghost" size="sm"
        @click="arr(bloco.tipo === 'tabs' ? 'tabs' : 'cols').push({ title: '', content: '' })"
      />
    </template>

    <template v-else-if="bloco.tipo === 'cards'">
      <div v-for="(c, i) in arr<{ title: string; desc: string; url: string; imagem: string }>('items')" :key="i" class="cartao">
        <div class="linha">
          <input v-model="c.title" class="ui-input forte" :placeholder="`Título do cartão ${i + 1}`" :aria-label="`Título ${i + 1}`" />
          <UiButton label="Remover cartão" icon="x" icon-only variant="ghost" size="sm" @click="arr('items').splice(i, 1)" />
        </div>
        <input v-model="c.desc" class="ui-input" placeholder="Texto curto" :aria-label="`Texto ${i + 1}`" />
        <div class="linha">
          <input v-model="c.url" class="ui-input" type="url" placeholder="Link (opcional)" :aria-label="`Link ${i + 1}`" />
          <input v-model="c.imagem" class="ui-input" type="url" placeholder="Imagem (opcional)" :aria-label="`Imagem ${i + 1}`" />
          <label class="upload" :aria-busy="enviando">
            <input type="file" class="visually-hidden" accept="image/*" @change="upload($event, (url) => (c.imagem = url))" />
            <AppIcon name="upload" /><span class="visually-hidden">Enviar imagem</span>
          </label>
        </div>
      </div>
      <UiButton label="Cartão" icon="plus" variant="ghost" size="sm" @click="arr('items').push({ title: '', desc: '', url: '', imagem: '' })" />
    </template>

    <template v-else-if="bloco.tipo === 'stats'">
      <div v-for="(n, i) in arr<{ valor: string; rotulo: string }>('items')" :key="i" class="linha">
        <input v-model="n.valor" class="ui-input simbolo" placeholder="70%" :aria-label="`Número ${i + 1}`" />
        <input v-model="n.rotulo" class="ui-input" placeholder="dos alunos acertaram" :aria-label="`Explicação ${i + 1}`" />
        <UiButton label="Remover número" icon="x" icon-only variant="ghost" size="sm" @click="arr('items').splice(i, 1)" />
      </div>
      <UiButton v-if="arr('items').length < 6" label="Número" icon="plus" variant="ghost" size="sm" @click="arr('items').push({ valor: '', rotulo: '' })" />
    </template>

    <template v-else-if="bloco.tipo === 'faq'">
      <div v-for="(f, i) in arr<{ pergunta: string; resposta: string }>('items')" :key="i" class="cartao">
        <div class="linha">
          <input v-model="f.pergunta" class="ui-input forte" placeholder="Pergunta" :aria-label="`Pergunta ${i + 1}`" />
          <UiButton label="Remover pergunta" icon="x" icon-only variant="ghost" size="sm" @click="arr('items').splice(i, 1)" />
        </div>
        <textarea v-model="f.resposta" class="ui-textarea" rows="2" placeholder="Resposta" :aria-label="`Resposta ${i + 1}`" />
      </div>
      <UiButton label="Pergunta" icon="plus" variant="ghost" size="sm" @click="arr('items').push({ pergunta: '', resposta: '' })" />
    </template>

    <template v-else-if="bloco.tipo === 'spoiler'">
      <textarea v-model="d.pergunta" class="ui-textarea forte" rows="2" placeholder="Pergunta ou desafio" aria-label="Pergunta" />
      <textarea v-model="d.resposta" class="ui-textarea" rows="3" placeholder="Resposta (fica escondida até o aluno clicar)" aria-label="Resposta" />
      <input v-model="d.rotulo" class="ui-input curto" placeholder="Ver resposta" aria-label="Texto do botão" />
    </template>

    <template v-else-if="bloco.tipo === 'person'">
      <div class="pessoa">
        <label class="foto" :aria-busy="enviando">
          <img v-if="d.foto" :src="d.foto" alt="" />
          <AppIcon v-else name="camera" />
          <input type="file" class="visually-hidden" accept="image/*" @change="upload($event, (url) => (d.foto = url))" />
          <span class="visually-hidden">Enviar foto</span>
        </label>
        <div class="ed">
          <input v-model="d.nome" class="ui-input forte" placeholder="Nome" aria-label="Nome" />
          <input v-model="d.papel" class="ui-input" placeholder="Quem é (ex.: Matemática, 1815–1852)" aria-label="Quem é" />
        </div>
      </div>
      <textarea v-model="d.bio" class="ui-textarea" rows="3" placeholder="Por que essa pessoa importa para a aula" aria-label="Sobre" />
      <input v-model="d.url" class="ui-input" type="url" placeholder="Link para saber mais (opcional)" aria-label="Link" />
    </template>

    <template v-else-if="bloco.tipo === 'mindmap'">
      <input v-model="d.centro" class="ui-input forte" placeholder="Tema central" aria-label="Tema central" />
      <div class="grade" data-n="2">
        <div v-for="(r, i) in arr<{ title: string; items: string[] }>('ramos')" :key="i" class="cartao">
          <div class="linha">
            <input v-model="r.title" class="ui-input forte" :placeholder="`Ramo ${i + 1}`" :aria-label="`Ramo ${i + 1}`" />
            <UiButton label="Remover ramo" icon="x" icon-only variant="ghost" size="sm" @click="arr('ramos').splice(i, 1)" />
          </div>
          <div v-for="(_, j) in arr<string>('items', r)" :key="j" class="linha">
            <input v-model="r.items[j]" class="ui-input" placeholder="Ideia" :aria-label="`Ideia ${j + 1} do ramo ${i + 1}`" />
            <UiButton label="Remover ideia" icon="minus" icon-only variant="ghost" size="sm" @click="r.items.splice(j, 1)" />
          </div>
          <UiButton label="Ideia" icon="plus" variant="ghost" size="sm" @click="arr<string>('items', r).push('')" />
        </div>
      </div>
      <UiButton v-if="arr('ramos').length < 6" label="Ramo" icon="plus" variant="ghost" size="sm" @click="arr('ramos').push({ title: '', items: [''] })" />
    </template>

    <template v-else-if="bloco.tipo === 'countdown'">
      <input v-model="d.title" class="ui-input forte" placeholder="Ex.: Falta para a prova final" aria-label="Título" />
      <label class="ui-field">
        <span class="ui-label">Data e hora</span>
        <input v-model="d.data" class="ui-input" type="datetime-local" />
      </label>
    </template>

    <template v-else-if="bloco.tipo === 'map'">
      <input v-model="d.local" class="ui-input" placeholder="Endereço ou lugar (ex.: Museu do Ipiranga, São Paulo)" aria-label="Lugar" />
      <div class="linha">
        <input v-model="d.legenda" class="ui-input" placeholder="Legenda (opcional)" aria-label="Legenda" />
        <select v-model.number="d.zoom" class="ui-select curto" aria-label="Aproximação">
          <option :value="5">País</option>
          <option :value="11">Cidade</option>
          <option :value="15">Bairro</option>
          <option :value="18">Rua</option>
        </select>
      </div>
    </template>

    <template v-else-if="bloco.tipo === 'practice'">
      <input v-model="d.title" class="ui-input forte" placeholder="Nome da prática (ex.: Medindo a sombra)" aria-label="Nome da prática" />
      <div class="linha">
        <input v-model="d.objetivo" class="ui-input" placeholder="Objetivo" aria-label="Objetivo" />
        <input v-model="d.tempo" class="ui-input curto" placeholder="30 min" aria-label="Tempo" />
      </div>
      <div class="grade" data-n="2">
        <div class="cartao">
          <p class="dica">Materiais</p>
          <div v-for="(_, i) in arr<string>('materiais')" :key="i" class="linha">
            <input v-model="arr<string>('materiais')[i]" class="ui-input" placeholder="Material" :aria-label="`Material ${i + 1}`" />
            <UiButton label="Remover material" icon="minus" icon-only variant="ghost" size="sm" @click="arr('materiais').splice(i, 1)" />
          </div>
          <UiButton label="Material" icon="plus" variant="ghost" size="sm" @click="arr('materiais').push('')" />
        </div>
        <div class="cartao">
          <p class="dica">Passos</p>
          <div v-for="(_, i) in arr<string>('passos')" :key="i" class="linha">
            <input v-model="arr<string>('passos')[i]" class="ui-input" placeholder="O que fazer" :aria-label="`Passo ${i + 1}`" />
            <UiButton label="Remover passo" icon="minus" icon-only variant="ghost" size="sm" @click="arr('passos').splice(i, 1)" />
          </div>
          <UiButton label="Passo" icon="plus" variant="ghost" size="sm" @click="arr('passos').push('')" />
        </div>
      </div>
      <input v-model="d.entrega" class="ui-input" placeholder="O que entregar no fim (opcional)" aria-label="Entrega" />
    </template>
  </div>
</template>

<style scoped>
@layer components {
  .ed { display: grid; gap: var(--space-3); }
  .linha { display: flex; align-items: center; gap: var(--space-2); }
  .linha > .ui-input:not(.curto):not(.simbolo) { flex: 1; min-inline-size: 0; }
  .curto { inline-size: auto; min-inline-size: 7rem; flex: none; }
  .forte { font-weight: 650; }
  .simbolo { inline-size: 6rem; flex: none; font-family: var(--font-mono); text-align: center; }
  .formula { font: 500 var(--text-lg) / 1.3 var(--font-mono); text-align: center; block-size: auto; min-block-size: 3rem; }
  .marca { inline-size: 1.75rem; flex: none; color: var(--color-text-muted); font: 500 var(--text-xs) / 1 var(--font-mono); }
  .dica { margin: 0; color: var(--color-text-muted); font: 500 var(--text-xs) / 1.2 var(--font-mono); text-transform: uppercase; letter-spacing: 0.08em; }
  .cartao { display: grid; gap: var(--space-2); padding: var(--space-3); border: var(--line); border-radius: var(--radius-sm); }
  .grade { display: grid; gap: var(--space-3); }
  @media (min-width: 40rem) {
    .grade[data-n="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grade[data-n="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  .upload {
    display: inline-grid; place-items: center; flex: none; inline-size: var(--control-h, 2.5rem); block-size: var(--control-h, 2.5rem);
    border: var(--line); border-radius: var(--radius-sm); cursor: pointer;
  }
  .upload:has(input:focus-visible), .foto:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  .pessoa { display: grid; grid-template-columns: auto 1fr; gap: var(--space-3); align-items: center; }
  .foto {
    display: grid; place-items: center; inline-size: 4.5rem; aspect-ratio: 1; overflow: hidden; cursor: pointer;
    border: 1px dashed var(--color-line); border-radius: 50%; color: var(--color-text-muted);
  }
  .foto img { inline-size: 100%; block-size: 100%; object-fit: cover; }
}
</style>
