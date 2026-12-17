import { ligarCarregamento } from '@/composables/carregandoPagina'
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    /** Nome que aparece na cortina de troca de página e no <title>. */
    title?: string
    /** Só para quem está logado: manda para /entrar e volta depois. */
    requiresAuth?: boolean
    /** Só para visitante (entrar, cadastro): logado vai direto para as turmas. */
    guestOnly?: boolean
    /** Telas de acesso: de que lado fica o painel do formulário. */
    authSide?: 'left' | 'right'
    /** Telas de acesso: texto grande do lado visual. */
    authVisual?: { kicker: string; title: string; foto?: string; pontos?: { n: string; titulo: string; texto: string }[] }
    /** Moldura: site (padrão), app (painel com sidebar) ou bare (tela cheia). */
    layout?: 'site' | 'app' | 'bare'
  }
}

const app = { layout: 'app' as const, requiresAuth: true }

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'inicio', component: HomeView, meta: { title: 'Início' } },

    // Telas de acesso: todas dentro do mesmo layout, que anima o painel entre elas
    {
      path: '/conta',
      component: () => import('@/components/layout/AuthLayout.vue'),
      meta: { title: 'Conta' },
      children: [
        { path: '', redirect: '/entrar' },
        {
          path: '/entrar', name: 'entrar', component: () => import('@/views/auth/EntrarView.vue'),
          meta: { title: 'Entrar', guestOnly: true, authSide: 'left', authVisual: { kicker: 'De volta à sala', title: 'Tudo te esperando lá dentro.', foto: 'auth-entrar', pontos: [{ n: '01', titulo: 'Turmas', texto: 'Atividades e avisos num lugar só' }, { n: '02', titulo: 'Provas', texto: 'Com hora para abrir e fechar' }, { n: '03', titulo: 'Notas', texto: 'Assim que o professor liberar' }] } },
        },
        {
          path: '/cadastro', name: 'cadastro', component: () => import('@/views/auth/CadastroView.vue'),
          meta: { title: 'Criar conta', guestOnly: true, authSide: 'left', authVisual: { kicker: 'Leva um minuto', title: 'Três passos até a sua turma.', foto: 'auth-cadastro', pontos: [{ n: '01', titulo: 'Crie a conta', texto: 'De graça, com e-mail ou Google' }, { n: '02', titulo: 'Monte a turma', texto: 'Dê um nome e pronto' }, { n: '03', titulo: 'Passe o código', texto: 'Os alunos entram na hora' }] } },
        },
        {
          path: '/esqueci-senha', name: 'esqueci-senha', component: () => import('@/views/auth/EsqueciSenhaView.vue'),
          meta: { title: 'Esqueci minha senha', guestOnly: true, authSide: 'left', authVisual: { kicker: 'Acontece', title: 'Senha nova em um minuto', foto: 'auth-entrar' } },
        },
        {
          path: '/redefinir-senha/:uid/:token', name: 'redefinir-senha', component: () => import('@/views/auth/RedefinirSenhaView.vue'),
          props: true,
          meta: { title: 'Nova senha', authSide: 'left', authVisual: { kicker: 'Quase lá', title: 'Escolha uma senha nova', foto: 'auth-entrar' } },
        },
        {
          path: '/sessao-expirada', name: 'sessao-expirada', component: () => import('@/views/auth/SessaoExpiradaView.vue'),
          meta: { title: 'Sessão expirada', authSide: 'left', authVisual: { kicker: 'Por segurança', title: 'Até já', foto: 'auth-entrar' } },
        },
      ],
    },

    // Área logada
    { path: '/turmas', name: 'turmas', component: () => import('@/views/turmas/TurmasView.vue'), meta: { ...app, title: 'Minhas turmas' } },
    { path: '/turmas/todas', name: 'turmas-todas', component: () => import('@/views/painel/TurmasListaView.vue'), meta: { ...app, title: 'Turmas' } },
    { path: '/turmas/arquivadas', name: 'turmas-arquivadas', component: () => import('@/views/painel/ArquivadasView.vue'), meta: { ...app, title: 'Turmas arquivadas' } },
    { path: '/calendario', name: 'calendario', component: () => import('@/views/painel/CalendarioView.vue'), meta: { ...app, title: 'Calendário' } },
    { path: '/a-fazer', name: 'a-fazer', component: () => import('@/views/painel/AFazerView.vue'), meta: { ...app, title: 'A fazer' } },
    { path: '/boletim', name: 'boletim', component: () => import('@/views/painel/BoletimView.vue'), meta: { ...app, title: 'Boletim' } },
    { path: '/banco', name: 'banco', component: () => import('@/views/banco/BancoView.vue'), meta: { ...app, title: 'Banco de questões' } },
    { path: '/arquivos', name: 'arquivos', component: () => import('@/views/painel/ArquivosView.vue'), meta: { ...app, title: 'Arquivos' } },
    { path: '/configuracoes/:secao?', name: 'configuracoes', component: () => import('@/views/painel/ConfiguracoesView.vue'), props: (r) => ({ secao: r.params.secao || 'perfil' }), meta: { ...app, title: 'Configurações' } },
    { path: '/convite/:codigo', name: 'convite', component: () => import('@/views/turmas/ConviteView.vue'), props: true, meta: { ...app, title: 'Entrar na turma' } },
    {
      path: '/turmas/:id(\\d+)',
      component: () => import('@/views/turmas/TurmaView.vue'),
      props: (r) => ({ id: Number(r.params.id) }),
      meta: { ...app, title: 'Turma' },
      children: [
        { path: '', name: 'turma', component: () => import('@/views/turmas/TurmaMural.vue'), meta: { ...app, title: 'Mural' } },
        { path: 'atividades', name: 'turma-atividades', component: () => import('@/views/turmas/TurmaAtividades.vue'), meta: { ...app, title: 'Atividades' } },
        { path: 'grupo', name: 'turma-grupo', component: () => import('@/views/turmas/TurmaGrupo.vue'), meta: { ...app, title: 'Grupo' } },
        { path: 'trilhas', name: 'turma-trilhas', component: () => import('@/views/turmas/TurmaTrilhas.vue'), meta: { ...app, title: 'Trilhas' } },
        { path: 'notas', name: 'turma-notas', component: () => import('@/views/turmas/TurmaNotas.vue'), meta: { ...app, title: 'Notas' } },
        { path: 'pessoas', name: 'turma-pessoas', component: () => import('@/views/turmas/TurmaPessoas.vue'), meta: { ...app, title: 'Pessoas' } },
        { path: 'ajustes', name: 'turma-ajustes', component: () => import('@/views/turmas/TurmaAjustes.vue'), meta: { ...app, title: 'Ajustes' } },
      ],
    },
    {
      path: '/turmas/:id(\\d+)/atividades/nova',
      name: 'atividade-nova',
      component: () => import('@/views/atividades/AtividadeEditorView.vue'),
      props: (r) => ({ turmaId: Number(r.params.id), tipoInicial: ['material', 'tarefa', 'prova'].includes(String(r.query.tipo)) ? r.query.tipo : undefined }),
      meta: { ...app, title: 'Nova atividade' },
    },
    {
      path: '/turmas/:id(\\d+)/atividades/:aid(\\d+)',
      name: 'atividade',
      component: () => import('@/views/atividades/AtividadeView.vue'),
      props: (r) => ({ turmaId: Number(r.params.id), atividadeId: Number(r.params.aid) }),
      meta: { ...app, title: 'Atividade' },
    },
    {
      path: '/turmas/:id(\\d+)/atividades/:aid(\\d+)/editar',
      name: 'atividade-editar',
      component: () => import('@/views/atividades/AtividadeEditorView.vue'),
      props: (r) => ({ turmaId: Number(r.params.id), atividadeId: Number(r.params.aid) }),
      meta: { ...app, title: 'Editar atividade' },
    },
    { path: '/perfil', redirect: '/configuracoes' },

    // Telas de sistema
    { path: '/certificado/:codigo', name: 'certificado', component: () => import('@/views/CertificadoView.vue'), props: true, meta: { title: 'Certificado', layout: 'bare' } },
    { path: '/chamada/:id(\\d+)', name: 'chamada', component: () => import('@/views/ChamadaView.vue'), props: (r) => ({ id: Number(r.params.id) }), meta: { title: 'Chamada', layout: 'bare', requiresAuth: true } },
    { path: '/aovivo/:id(\\d+)', name: 'aovivo', component: () => import('@/views/AoVivoView.vue'), props: (r) => ({ id: Number(r.params.id) }), meta: { title: 'Quiz ao vivo', layout: 'bare', requiresAuth: true } },
    { path: '/403', name: '403', component: () => import('@/views/system/ForbiddenView.vue'), meta: { title: 'Sem permissão', layout: 'bare' } },
    { path: '/500', name: '500', component: () => import('@/views/system/ServerErrorView.vue'), meta: { title: 'Erro no servidor', layout: 'bare' } },
    { path: '/offline', name: 'offline', component: () => import('@/views/system/OfflineView.vue'), meta: { title: 'Sem conexão', layout: 'bare' } },

    { path: '/termos', name: 'termos', component: () => import('@/views/legal/LegalView.vue'), meta: { title: 'Termos de uso' } },
    { path: '/privacidade', name: 'privacidade', component: () => import('@/views/legal/LegalView.vue'), meta: { title: 'Política de privacidade' } },
    { path: '/:pathMatch(.*)*', name: 'nao-encontrado', component: () => import('@/views/NotFoundView.vue'), meta: { title: 'Não encontrado' } },
  ],
  // O App cuida do scroll (topo na troca de página, âncora quando tem #)
  scrollBehavior: () => false,
})

ligarCarregamento(router)

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isLoggedIn) return { name: 'entrar', query: { redirect: to.fullPath } }
  if (to.meta.guestOnly && auth.isLoggedIn) return '/turmas'
})
