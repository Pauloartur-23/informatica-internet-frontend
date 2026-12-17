<script setup lang="ts">
/** Mural: avisos do professor e, ao lado, o código da turma e as próximas entregas. */
import { computed, inject, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import UiButton from '@/components/kit/UiButton.vue'
import UiDropdown, { type MenuItem } from '@/components/kit/UiDropdown.vue'
import UserAvatar from '@/components/kit/UserAvatar.vue'
import EmptyState from '@/components/kit/EmptyState.vue'
import SkeletonBlock from '@/components/kit/SkeletonBlock.vue'
import AppIcon from '@/components/kit/AppIcon.vue'
import ApiStatus from '@/components/app/ApiStatus.vue'
import CodigoTicket from '@/components/turmas/CodigoTicket.vue'
import ComentariosLista from '@/components/comentarios/ComentariosLista.vue'
import { arquivosApi, atividadesApi, avisosApi, turmasApi, type Atividade, type Aviso } from '@/api/sala'
import { errorMessage } from '@/api/errors'
import { TURMA_KEY, tipoLabel, nomeAtividade } from '@/composables/turma'
import { bytes, dateAndTime, relative } from '@/composables/format'
import { useConfirm } from '@/composables/useConfirm'
import { useToast } from '@/composables/useToast'

const ctx = inject(TURMA_KEY)!
const { turma, souProfessor } = ctx
const confirm = useConfirm()
const toast = useToast()

const avisos = ref<Aviso[]>([])
const atividades = ref<Atividade[]>([])
const carregando = ref(true)
const erro = ref('')
const texto = ref('')
const publicando = ref(false)
const imagem = ref('')
const enviandoFoto = ref(false)
const anexos = ref<File[]>([])
const inputFoto = ref<HTMLInputElement | null>(null)
const inputAnexo = ref<HTMLInputElement | null>(null)
const LIMITE = 25 * 1024 * 1024

async function escolherFoto(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!f) return
  if (!f.type.startsWith('image/')) return toast.show('Escolha uma imagem (JPG, PNG, WebP ou GIF).', 'error')
  if (f.size > LIMITE) return toast.show('A imagem passa de 25 MB.', 'error')
  enviandoFoto.value = true
  try {
    const a = await arquivosApi.enviar(f)
    imagem.value = a.url ?? ''
  } catch (err) {
    toast.show(errorMessage(err), 'error')
  } finally {
    enviandoFoto.value = false
  }
}
function escolherAnexos(e: Event) {
  const fs = [...((e.target as HTMLInputElement).files ?? [])]
  ;(e.target as HTMLInputElement).value = ''
  const grandes = fs.filter((f) => f.size > LIMITE)
  if (grandes.length) toast.show(`Ficaram de fora (mais de 25 MB): ${grandes.map((f) => f.name).join(', ')}`, 'error')
  anexos.value = [...anexos.value, ...fs.filter((f) => f.size <= LIMITE)].slice(0, 8)
}

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    const [a, at] = await Promise.all([turmasApi.avisos(turma.value.id), atividadesApi.listar({ turma: turma.value.id })])
    avisos.value = a
    atividades.value = at
  } catch (e) {
    erro.value = errorMessage(e)
  } finally {
    carregando.value = false
  }
}
onMounted(carregar)

const proximas = computed(() =>
  atividades.value
    .filter((a) => a.prazo && a.tipo !== 'material' && a.status === 'publicada' && new Date(a.prazo) > new Date())
    .sort((a, b) => a.prazo!.localeCompare(b.prazo!))
    .slice(0, 4),
)
const recentes = computed(() => atividades.value.filter((a) => a.status === 'publicada').slice(0, 3))

async function publicar() {
  if (!texto.value.trim()) return
  publicando.value = true
  try {
    const aviso = await turmasApi.publicarAviso(turma.value.id, { texto: texto.value.trim(), imagem: imagem.value || undefined })
    for (const f of anexos.value) aviso.anexos.push(await arquivosApi.enviar(f, { aviso: aviso.id }))
    avisos.value = [aviso, ...avisos.value]
    texto.value = ''
    imagem.value = ''
    anexos.value = []
    toast.show('Aviso publicado no mural.')
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  } finally {
    publicando.value = false
  }
}

function menu(aviso: Aviso): MenuItem[] {
  return [
    { label: aviso.fixado ? 'Desafixar' : 'Fixar no topo', icon: 'pin', action: () => fixar(aviso) },
    { label: 'Apagar', icon: 'trash', danger: true, action: () => apagar(aviso) },
  ]
}
async function fixar(aviso: Aviso) {
  try {
    const novo = await avisosApi.atualizar(aviso.id, { fixado: !aviso.fixado })
    avisos.value = avisos.value.map((a) => (a.id === aviso.id ? novo : a)).sort((a, b) => Number(b.fixado) - Number(a.fixado) || b.criado_em.localeCompare(a.criado_em))
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
async function apagar(aviso: Aviso) {
  if (!(await confirm({ title: 'Apagar aviso?', text: 'Ele some do mural para todos.', confirmLabel: 'Apagar', danger: true }))) return
  try {
    await avisosApi.apagar(aviso.id)
    avisos.value = avisos.value.filter((a) => a.id !== aviso.id)
  } catch (e) {
    toast.show(errorMessage(e), 'error')
  }
}
</script>

<template>
  <div class="mural">
    <aside class="lado">
      <CodigoTicket v-if="souProfessor" :codigo="turma.codigo" :nome="turma.nome" compact />

      <section class="painel" aria-labelledby="prox">
        <h2 id="prox" class="label muted">Próximas entregas</h2>
        <SkeletonBlock v-if="carregando" :lines="2" />
        <p v-else-if="!proximas.length" class="muted small">Nada com prazo por enquanto.</p>
        <ul v-else role="list" class="prox-lista">
          <li v-for="a in proximas" :key="a.id">
            <RouterLink :to="`/turmas/${turma.id}/atividades/${a.id}`" class="prox">
              <span class="label accent">{{ nomeAtividade(a) }} · {{ relative(a.prazo!) }}</span>
              <strong>{{ a.titulo }}</strong>
              <span class="muted small">{{ dateAndTime(a.prazo!) }}</span>
            </RouterLink>
          </li>
        </ul>
        <RouterLink :to="`/turmas/${turma.id}/atividades`" class="ver-tudo">Ver todas as atividades <AppIcon name="arrowRight" /></RouterLink>
      </section>
    </aside>

    <div class="feed">
      <ApiStatus :error="erro" @retry="carregar" />

      <form v-if="souProfessor" class="compor" @submit.prevent="publicar">
        <label for="aviso" class="visually-hidden">Escrever aviso para a turma</label>
        <textarea id="aviso" v-model="texto" class="ui-textarea" rows="3" placeholder="Escreva um aviso para a turma…" />
        <div v-if="imagem || enviandoFoto" class="compor-foto">
          <SkeletonBlock v-if="enviandoFoto" height="9rem" />
          <img v-else :src="imagem" alt="Foto do aviso" />
          <button v-if="imagem" type="button" class="tirar" aria-label="Tirar foto" title="Tirar foto" @click="imagem = ''"><AppIcon name="x" /></button>
        </div>
        <ul v-if="anexos.length" class="anexos" role="list">
          <li v-for="(f, i) in anexos" :key="i" class="anexo"><AppIcon name="paperclip" /> <span class="anexo-nome">{{ f.name }}</span> <span class="muted">{{ bytes(f.size) }}</span>
            <button type="button" class="tirar-anexo" :aria-label="`Tirar ${f.name}`" @click="anexos.splice(i, 1)"><AppIcon name="x" /></button></li>
        </ul>
        <div class="compor-acoes">
          <input ref="inputFoto" type="file" accept="image/*" hidden @change="escolherFoto" />
          <input ref="inputAnexo" type="file" multiple hidden @change="escolherAnexos" />
          <UiButton label="Foto" icon="image" variant="ghost" size="sm" :disabled="enviandoFoto" @click="inputFoto?.click()" />
          <UiButton label="Anexo" icon="paperclip" variant="ghost" size="sm" @click="inputAnexo?.click()" />
          <span class="compor-espaco" />
          <UiButton label="Publicar no mural" type="submit" variant="primary" icon="send" :loading="publicando" :disabled="!texto.trim() || enviandoFoto" />
        </div>
      </form>

      <template v-if="carregando">
        <SkeletonBlock v-for="i in 2" :key="i" height="7rem" />
      </template>

      <template v-else>
        <article v-for="a in recentes" :key="`at-${a.id}`" class="item item-atividade">
          <span class="icone" aria-hidden="true"><AppIcon :name="a.tipo === 'prova' ? 'checkSquare' : a.tipo === 'tarefa' ? 'edit' : 'book'" /></span>
          <div class="item-corpo">
            <p class="small muted">{{ a.autor_nome || 'Professor' }} lançou {{ nomeAtividade(a) === 'Material' ? 'um material' : `uma ${nomeAtividade(a).toLowerCase()}` }} · {{ relative(a.criado_em) }}</p>
            <RouterLink :to="`/turmas/${turma.id}/atividades/${a.id}`" class="item-link">{{ a.titulo }}</RouterLink>
          </div>
        </article>

        <article v-for="a in avisos" :key="a.id" class="item" :data-fixado="a.fixado || undefined">
          <header class="item-head">
            <UserAvatar :name="a.autor_nome || 'Professor'" size="sm" />
            <div class="quem">
              <strong>{{ a.autor_nome || 'Professor' }}</strong>
              <span class="small muted"><AppIcon v-if="a.fixado" name="pin" class="pin" /> {{ relative(a.criado_em) }}</span>
            </div>
            <UiDropdown v-if="souProfessor" label="Opções do aviso" icon="more" icon-only :items="menu(a)" />
          </header>
          <p class="texto">{{ a.texto }}</p>
          <a v-if="a.imagem" :href="a.imagem" target="_blank" rel="noopener" class="aviso-foto"><img :src="a.imagem" alt="Foto do aviso" loading="lazy" /></a>
          <ul v-if="a.anexos?.length" class="anexos" role="list">
            <li v-for="f in a.anexos" :key="f.id"><a :href="f.url || undefined" class="anexo anexo--link" target="_blank" rel="noopener"><AppIcon name="paperclip" /> <span class="anexo-nome">{{ f.nome }}{{ f.tipo_arquivo ? `.${f.tipo_arquivo}` : '' }}</span> <span class="muted">{{ bytes(f.tamanho) }}</span></a></li>
          </ul>
          <ComentariosLista class="aviso-cm" :alvo="{ aviso: a.id }" :sou-professor="souProfessor" :inicial="a.total_comentarios" recolher placeholder="Comentar para a turma…" />
        </article>

        <EmptyState
          v-if="!avisos.length && !recentes.length"
          icon="comment"
          title="O mural está vazio"
          :text="souProfessor ? 'Escreva um aviso ou lance a primeira atividade.' : 'Quando o professor publicar algo, aparece aqui.'"
          compact
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .mural { display: grid; gap: var(--space-6); align-items: start; }
  .lado { display: grid; gap: var(--space-4); }
  .painel { display: grid; gap: var(--space-3); padding: var(--space-4); border: var(--line); border-radius: var(--radius-md); }
  .prox-lista { display: grid; gap: var(--space-1); }
  .prox { display: grid; gap: 2px; padding: var(--space-2); margin-inline: calc(var(--space-2) * -1); border-radius: var(--radius-sm); text-decoration: none; color: inherit; }
  @media (hover: hover) { .prox:hover { background: var(--color-surface); } }
  .small { font-size: var(--text-sm); }
  .ver-tudo { display: inline-flex; align-items: center; gap: var(--space-2); min-block-size: 2.75rem; font-size: var(--text-sm); font-weight: 600; color: var(--color-accent-text); }
  .feed { display: grid; gap: var(--space-4); min-inline-size: 0; }
  .compor { display: grid; gap: var(--space-3); padding: var(--space-4); border: var(--line); border-radius: var(--radius-md); background: var(--color-surface); }
  .compor-acoes { display: flex; align-items: center; gap: var(--space-1); }
  .compor-espaco { flex: 1; }
  .compor-foto { position: relative; justify-self: start; max-inline-size: 22rem; }
  .compor-foto img { display: block; max-block-size: 12rem; border-radius: var(--radius-sm); }
  .tirar { position: absolute; inset: var(--space-2) var(--space-2) auto auto; display: grid; place-items: center; inline-size: 2rem; aspect-ratio: 1; border: 0; border-radius: 50%; background: oklch(15% 0 0 / 0.7); color: #fff; }
  .anexos { display: flex; flex-wrap: wrap; gap: var(--space-2); list-style: none; padding: 0; }
  .anexo { display: inline-flex; align-items: center; gap: var(--space-2); max-inline-size: 100%; min-block-size: 2.3rem; padding: 0 var(--space-3); border: var(--line); border-radius: var(--radius-sm); font-size: var(--text-sm); color: var(--color-text); text-decoration: none; }
  .anexo-nome { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-inline-size: 16rem; font-weight: 600; }
  @media (hover: hover) { .anexo--link:hover { border-color: var(--color-accent); } }
  .tirar-anexo { display: grid; place-items: center; border: 0; background: none; color: var(--color-text-muted); }
  .aviso-foto { display: block; overflow: hidden; border-radius: var(--radius-sm); border: var(--line); max-inline-size: 40rem; }
  .aviso-foto img { display: block; inline-size: 100%; max-block-size: 26rem; object-fit: cover; }
  .aviso-cm { padding-block-start: var(--space-2); border-block-start: var(--line); }
  .item { display: grid; gap: var(--space-3); padding: var(--space-4) var(--space-6); border: var(--line); border-radius: var(--radius-md); }
  .item[data-fixado] { border-color: color-mix(in oklch, var(--color-accent) 50%, transparent); }
  .item-head { display: flex; align-items: center; gap: var(--space-3); }
  .quem { display: grid; flex: 1; min-inline-size: 0; }
  .pin { display: inline-block; inline-size: 0.85rem; vertical-align: -2px; color: var(--color-accent-text); }
  .texto { white-space: pre-wrap; max-inline-size: 70ch; }
  .item-atividade { grid-template-columns: auto 1fr; align-items: center; background: var(--color-surface); }
  .icone { display: grid; place-items: center; inline-size: 2.5rem; aspect-ratio: 1; border-radius: 50%; background: color-mix(in oklch, var(--color-accent) 18%, transparent); color: var(--color-accent-text); }
  .item-corpo { display: grid; gap: 2px; min-inline-size: 0; }
  .item-link { font-weight: 700; color: inherit; }
  @media (width >= 64rem) {
    .mural { grid-template-columns: minmax(15rem, 4fr) minmax(0, 8fr); }
    .lado { position: sticky; inset-block-start: calc(var(--topbar-h) + var(--space-6)); }
  }
}
</style>
