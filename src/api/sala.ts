/** Tipos e chamadas da API da sala de aula (turmas, mural, atividades, entregas). */
import { http, query } from './http'

export type Papel = 'professor' | 'aluno'
export type TipoAtividade = 'material' | 'tarefa' | 'prova'
export type FormatoAtividade = 'padrao' | 'videoaula' | 'aula_ao_vivo' | 'prova_ao_vivo'
export type StatusAtividade = 'rascunho' | 'publicada' | 'arquivada'
export type QuandoResultado = 'imediato' | 'apos_prazo' | 'manual'
export type StatusEntrega = 'em_andamento' | 'enviada' | 'devolvida'

export interface Usuario { id: number; email: string; name: string | null; foto?: string; capa?: string; bio?: string; lembretes_email?: boolean; notificacoes_off?: Record<string, boolean> }

export interface Turma {
  id: number
  nome: string
  descricao: string
  materia: string
  capa: string
  cor: string
  codigo: string
  aceita_novos: boolean
  arquivada: boolean
  dono: number
  dono_nome: string | null
  papel: Papel | null
  total_alunos: number
  calculo_notas: CalculoNotas
  nota_maxima: string
  media_aprovacao: string
  criado_em: string
  atualizado_em: string
}
export type TurmaInput = Partial<Pick<Turma, 'nome' | 'descricao' | 'materia' | 'capa' | 'cor' | 'aceita_novos' | 'arquivada'>>
export type CalculoNotas = 'media_ponderada' | 'media_simples' | 'soma'

export interface Matricula { id: number; usuario: Usuario; papel: Papel; criado_em: string }
export interface ResumoPessoa {
  id: number; nome: string; email: string; foto: string; capa: string; bio: string; papel: Papel; dono: boolean; entrou_em: string; mensagens: number
  numeros: { atividades: number; entregues: number; media: number | null; atrasadas: number; anuladas: number } | null
}
export interface Aviso { id: number; turma: number; autor: number | null; autor_nome: string | null; texto: string; imagem: string; fixado: boolean; criado_em: string; anexos: Arquivo[]; total_comentarios: number }

export interface Bloco { id?: number; tipo: string; ordem?: number; dados: Record<string, unknown> }

export interface Atividade {
  id: number
  turma: number
  turma_nome: string
  autor: number | null
  autor_nome: string | null
  tipo: TipoAtividade
  formato: FormatoAtividade
  inicio_em: string | null
  duracao: number | null
  titulo: string
  descricao: string
  capa: string
  topico: string
  dificuldade: string
  tempo_estimado: string
  tags: string[]
  status: StatusAtividade
  fixada: boolean
  publicar_em: string | null
  prazo: string | null
  pontos: string | null
  rubrica: Criterio[]
  tempo_limite: number | null
  tentativas: number
  embaralhar: boolean
  sortear: number | null
  periodo: number | null
  mostrar_resultado: QuandoResultado
  resultado_liberado: boolean
  total_questoes: number
  criado_em: string
  atualizado_em: string
  blocos: Bloco[]
}
export interface Criterio { criterio: string; niveis: { nome: string; pontos: number }[] }
export type AtividadeInput = Partial<Omit<Atividade, 'id' | 'turma_nome' | 'autor' | 'autor_nome' | 'total_questoes' | 'criado_em' | 'atualizado_em' | 'resultado_liberado'>>

export interface Entrega {
  id: number
  atividade: number
  aluno?: Usuario
  tentativa: number
  status: StatusEntrega
  respostas: Record<string, unknown>
  texto: string
  links: string[]
  nota: string | null
  nota_automatica: string | null
  correcao: (Record<string, { acertou: boolean | null; pontos: string | null; comentario?: string }> & { _rubrica?: Record<string, number> }) | null
  comentario: string | null
  resultado_visivel?: boolean
  iniciada_em: string
  enviada_em: string | null
  termina_em: string | null
  atrasada: boolean
  saidas?: number
  anulada?: boolean
  atualizado_em: string
}

interface Pagina<T> { page: number; page_size: number; total_pages: number; results: T[] }

export const turmasApi = {
  listar: (arquivadas = false) => http.get<Turma[]>(`/api/turmas/${query({ arquivadas: arquivadas || undefined })}`),
  obter: (id: number) => http.get<Turma>(`/api/turmas/${id}/`),
  criar: (dados: TurmaInput) => http.post<Turma>('/api/turmas/', dados),
  atualizar: (id: number, dados: TurmaInput) => http.patch<Turma>(`/api/turmas/${id}/`, dados),
  apagar: (id: number) => http.del(`/api/turmas/${id}/`),
  entrar: (codigo: string) => http.post<Turma>('/api/turmas/entrar/', { codigo }),
  sair: (id: number) => http.post<void>(`/api/turmas/${id}/sair/`),
  novoCodigo: (id: number) => http.post<Turma>(`/api/turmas/${id}/novo-codigo/`),
  pessoas: (id: number) => http.get<Matricula[]>(`/api/turmas/${id}/pessoas/`),
  resumoPessoa: (turma: number, usuario: number) => http.get<ResumoPessoa>(`/api/turmas/${turma}/pessoas/${usuario}/resumo/`),
  gerenciarPessoa: (id: number, usuario: number, acao: 'remover' | Papel) =>
    http.post<Matricula | undefined>(`/api/turmas/${id}/pessoas/${usuario}/`, { acao }),
  avisos: (id: number) => http.get<Aviso[]>(`/api/turmas/${id}/avisos/`),
  publicarAviso: (id: number, dados: { texto: string; imagem?: string }) => http.post<Aviso>(`/api/turmas/${id}/avisos/`, dados),
}

export const avisosApi = {
  atualizar: (id: number, dados: Partial<Pick<Aviso, 'texto' | 'fixado'>>) => http.patch<Aviso>(`/api/avisos/${id}/`, dados),
  apagar: (id: number) => http.del(`/api/avisos/${id}/`),
}

export const atividadesApi = {
  async listar(filtros: { turma?: number; tipo?: TipoAtividade; status?: StatusAtividade } = {}) {
    const pagina = await http.get<Pagina<Atividade>>(`/api/atividades/${query({ ...filtros, page_size: 100 })}`)
    return pagina.results
  },
  obter: (id: number) => http.get<Atividade>(`/api/atividades/${id}/`),
  criar: (dados: AtividadeInput) => http.post<Atividade>('/api/atividades/', dados),
  atualizar: (id: number, dados: AtividadeInput) => http.patch<Atividade>(`/api/atividades/${id}/`, dados),
  apagar: (id: number) => http.del(`/api/atividades/${id}/`),
  duplicar: (id: number, turma?: number) => http.post<Atividade>(`/api/atividades/${id}/duplicar/`, turma ? { turma } : {}),
  iniciar: (id: number) => http.post<Entrega>(`/api/atividades/${id}/iniciar/`),
  minhasEntregas: (id: number) => http.get<Entrega[]>(`/api/atividades/${id}/minhas-entregas/`),
  entregas: (id: number) => http.get<Entrega[]>(`/api/atividades/${id}/entregas/`),
  liberarResultado: (id: number, liberado = true) =>
    http.post<{ resultado_liberado: boolean }>(`/api/atividades/${id}/liberar-resultado/`, { liberado }),
}

export const entregasApi = {
  obter: (id: number) => http.get<Entrega>(`/api/entregas/${id}/`),
  salvar: (id: number, dados: Partial<Pick<Entrega, 'respostas' | 'texto' | 'links'>>) => http.patch<Entrega>(`/api/entregas/${id}/`, dados),
  enviar: (id: number, dados: Partial<Pick<Entrega, 'respostas' | 'texto' | 'links'>> = {}) =>
    http.post<Entrega>(`/api/entregas/${id}/enviar/`, dados),
  /** Saiu da tela da prova: na 2ª vez o servidor anula a prova com nota zero. */
  sair: (id: number) => http.post<Entrega>(`/api/entregas/${id}/sair/`, {}),
  corrigir: (id: number, dados: { nota?: string | number | null; comentario?: string; correcao?: Entrega['correcao'] }) =>
    http.post<Entrega>(`/api/entregas/${id}/corrigir/`, dados),
}

export interface ResultadoBusca {
  turmas: Turma[]
  atividades: Pick<Atividade, 'id' | 'titulo' | 'descricao' | 'tipo' | 'prazo' | 'turma' | 'turma_nome'>[]
}
export const buscar = (q: string) => http.get<ResultadoBusca>(`/api/busca/${query({ q })}`)

export interface Arquivo { id: number; atividade: number | null; entrega: number | null; aviso?: number | null; nome: string; tipo_arquivo: string; tamanho: number; criado_em: string; url: string | null }
export const arquivosApi = {
  enviar(arquivo: File, destino: { atividade?: number; entrega?: number; aviso?: number } = {}) {
    const form = new FormData()
    form.append('arquivo', arquivo)
    if (destino.aviso) form.append('aviso', String(destino.aviso))
    if (destino.atividade) form.append('atividade', String(destino.atividade))
    if (destino.entrega) form.append('entrega', String(destino.entrega))
    return http.post<Arquivo>('/api/arquivos/', form)
  },
  listar: (filtro: { atividade?: number; entrega?: number }) => http.get<Arquivo[]>(`/api/arquivos/${query(filtro)}`),
  apagar: (id: number) => http.del(`/api/arquivos/${id}/`),
}

/* Comentários: no aviso, na atividade (turma) ou conversa particular aluno ↔ professor */
export interface Comentario { id: number; aviso: number | null; atividade: number | null; aluno: number | null; autor: number | null; autor_nome: string; autor_professor: boolean; texto: string; criado_em: string }
export type AlvoComentario = { aviso: number } | { atividade: number; aluno?: number; particular?: boolean }
export const comentariosApi = {
  listar: (alvo: AlvoComentario) => http.get<Comentario[]>(`/api/comentarios/${query(alvo as Record<string, string | number | boolean>)}`),
  criar: (dados: { aviso?: number; atividade?: number; aluno?: number | null; texto: string }) => http.post<Comentario>('/api/comentarios/', dados),
  apagar: (id: number) => http.del(`/api/comentarios/${id}/`),
}

/* Notas, períodos e boletim */
export interface Periodo { id?: number; nome: string; peso: string | number; inicio: string | null; fim: string | null; ordem?: number }
export interface ConfigNotas { turma: number; turma_nome: string; calculo_notas: CalculoNotas; nota_maxima: string; media_aprovacao: string; periodos: Periodo[] }
export type SituacaoNota = 'aprovado' | 'abaixo_da_media' | 'reprovado' | 'sem_notas'
export type EstadoNota = 'corrigida' | 'aguardando' | 'perdida' | 'pendente'
export interface NotaAtividade { id: number; titulo: string; tipo: TipoAtividade; pontos: string; prazo: string | null; periodo: number | null; nota: string | null; estado: EstadoNota }
export interface LinhaNotas { notas_periodos: Record<string, string | null>; final: string | null; situacao: SituacaoNota; atividades: NotaAtividade[] }
export interface NotasTurma extends ConfigNotas { alunos: (LinhaNotas & { aluno: { id: number; nome: string; email: string } })[] }
export interface BoletimTurma extends ConfigNotas, LinhaNotas { arquivada: boolean; professor: string }

export const notasApi = {
  turma: (id: number) => http.get<NotasTurma>(`/api/turmas/${id}/notas/`),
  periodos: (id: number) => http.get<ConfigNotas>(`/api/turmas/${id}/periodos/`),
  salvarPeriodos: (id: number, dados: Partial<Omit<ConfigNotas, 'turma' | 'turma_nome'>>) => http.put<ConfigNotas>(`/api/turmas/${id}/periodos/`, dados),
  boletim: () => http.get<BoletimTurma[]>('/api/boletim/'),
}

/* Banco de questões */
export interface Banco { id: number; nome: string; descricao: string; total: number; criado_em: string; atualizado_em: string }
export interface QuestaoBanco { id: number; banco: number; dados: Record<string, unknown>; tags: string[]; ordem: number; criado_em: string }
export const bancosApi = {
  listar: () => http.get<Banco[]>('/api/bancos/'),
  criar: (dados: Pick<Banco, 'nome'> & Partial<Pick<Banco, 'descricao'>>) => http.post<Banco>('/api/bancos/', dados),
  atualizar: (id: number, dados: Partial<Pick<Banco, 'nome' | 'descricao'>>) => http.patch<Banco>(`/api/bancos/${id}/`, dados),
  apagar: (id: number) => http.del(`/api/bancos/${id}/`),
  questoes: (id: number) => http.get<QuestaoBanco[]>(`/api/bancos/${id}/questoes/`),
  adicionar: (id: number, questoes: Record<string, unknown>[]) => http.post<QuestaoBanco[]>(`/api/bancos/${id}/questoes/`, { questoes }),
  atualizarQuestao: (id: number, dados: Record<string, unknown>) => http.patch<QuestaoBanco>(`/api/questoes/${id}/`, { dados }),
  apagarQuestao: (id: number) => http.del(`/api/questoes/${id}/`),
  analisar(entrada: { texto?: string; arquivo?: File }) {
    if (entrada.arquivo) {
      const form = new FormData()
      form.append('arquivo', entrada.arquivo)
      return http.post<{ questoes: Record<string, unknown>[]; total: number }>('/api/bancos/analisar/', form)
    }
    return http.post<{ questoes: Record<string, unknown>[]; total: number }>('/api/bancos/analisar/', { texto: entrada.texto ?? '' })
  },
}

/* Trilhas: sequência de atividades com progresso e certificado */
export interface PassoTrilha { atividade: number; titulo: string; tipo: TipoAtividade; prazo: string | null; tempo_estimado: string; status: StatusAtividade; feito?: boolean; liberado?: boolean }
export interface Trilha {
  id: number; turma: number; titulo: string; descricao: string; capa: string; sequencial: boolean; certificado: boolean
  carga_horaria: string; publicada: boolean; criado_em: string; atualizado_em: string; papel: Papel; passos: PassoTrilha[]
  progresso?: { feitos: number; total: number; concluida: boolean; certificado: string | null }
  progresso_turma?: { alunos: number; concluiram: number }
}
export type TrilhaInput = Partial<Pick<Trilha, 'turma' | 'titulo' | 'descricao' | 'capa' | 'sequencial' | 'certificado' | 'carga_horaria' | 'publicada'>> & { atividades?: number[] }
export interface DadosCertificado { codigo: string; aluno: string; trilha: string; descricao: string; carga_horaria: string; turma: string; professor: string; passos: number; emitido_em: string }
export interface ProgressoAluno { aluno: { id: number; nome: string; foto: string }; feitas: number[]; total: number }
export const trilhasApi = {
  listar: (turma: number) => http.get<Trilha[]>(`/api/trilhas/${query({ turma })}`),
  criar: (dados: TrilhaInput) => http.post<Trilha>('/api/trilhas/', dados),
  atualizar: (id: number, dados: TrilhaInput) => http.patch<Trilha>(`/api/trilhas/${id}/`, dados),
  apagar: (id: number) => http.del(`/api/trilhas/${id}/`),
  certificado: (id: number) => http.get<DadosCertificado>(`/api/trilhas/${id}/certificado/`),
  progresso: (id: number) => http.get<ProgressoAluno[]>(`/api/trilhas/${id}/progresso/`),
  verificar: (codigo: string) => http.get<DadosCertificado>(`/api/certificados/${encodeURIComponent(codigo)}/`),
}
export const leiturasApi = {
  listar: (turma?: number) => http.get<{ id: number; atividade: number }[]>(`/api/leituras/${query({ turma })}`),
  marcar: (atividade: number) => http.post('/api/leituras/', { atividade }),
  desmarcar: (atividade: number) => http.del(`/api/leituras/desmarcar/${query({ atividade })}`),
}

/* Quiz ao vivo */
export type EstadoAoVivo = 'espera' | 'pergunta' | 'resultado' | 'fim'
export interface LinhaRanking { posicao: number; aluno: number; nome: string; foto: string; pontos: number; acertos: number }
export interface SessaoAoVivo {
  id: number; turma: number; turma_nome: string; atividade: number; titulo: string; estado: EstadoAoVivo
  indice: number; total: number; segundos: number; restante: number | null; papel: Papel; participantes: number
  responderam?: number
  pergunta?: { id: number; modo: 'multipla_escolha' | 'verdadeiro_falso'; enunciado: string; alternativas?: ({ texto: string; imagem?: string } | string)[]; correta?: number; respostaVf?: boolean; explicacao?: string; imagem?: string }
  distribuicao?: Record<string, number>
  minha_resposta?: { resposta: unknown; correta?: boolean; pontos?: number } | null
  ranking?: LinhaRanking[]
  eu?: { posicao: number | null; pontos: number; acertos: number }
}
export const aoVivoApi = {
  abertas: (turma?: number) => http.get<{ id: number; turma: number; turma_nome: string; titulo: string; estado: EstadoAoVivo }[]>(`/api/aovivo/${query({ turma })}`),
  abrir: (atividade: number, segundos = 20) => http.post<SessaoAoVivo>('/api/aovivo/', { atividade, segundos }),
  estado: (id: number) => http.get<SessaoAoVivo>(`/api/aovivo/${id}/`),
  avancar: (id: number, acao: 'proximo' | 'encerrar' = 'proximo') => http.post<SessaoAoVivo>(`/api/aovivo/${id}/avancar/`, { acao }),
  responder: (id: number, resposta: unknown) => http.post<SessaoAoVivo>(`/api/aovivo/${id}/responder/`, { resposta }),
}

/* Notificações do servidor, push do navegador e calendário .ics */
export type TipoNotificacao = 'atividade' | 'aviso' | 'comentario' | 'correcao' | 'entrega' | 'membro' | 'aovivo' | 'mensagem' | 'convite'
export interface NotificacaoServidor { id: number; tipo: TipoNotificacao; titulo: string; texto: string; link: string; turma: number | null; turma_nome: string; lida: boolean; mostrar_em: string }
export const notificacoesApi = {
  listar: () => http.get<{ nao_lidas: number; itens: NotificacaoServidor[] }>('/api/notificacoes/'),
  lida: (id: number) => http.post(`/api/notificacoes/${id}/lida/`, {}),
  lerTodas: () => http.post('/api/notificacoes/ler-todas/', {}),
  chavePush: () => http.get<{ chave: string }>('/api/notificacoes/push-chave/'),
  inscreverPush: (inscricao: PushSubscriptionJSON) => http.post('/api/notificacoes/push/', inscricao),
  agenda: (novo = false) => http.post<{ url: string }>('/api/notificacoes/agenda/', novo ? { novo: 1 } : {}),
}

/* Grupo da turma, convites e videochamadas */
export interface MensagemGrupo {
  id: number
  autor: number
  autor_nome: string
  autor_foto: string
  texto: string
  apagada: boolean
  responde_a: number | null
  criado_em: string
  anexo?: { url: string; tipo: 'imagem' | 'audio' | 'arquivo'; nome: string; tamanho: number; duracao: number | null } | null
  reacoes?: Record<string, number[]>
}
export const REACOES = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const
export const conversasApi = {
  listar: (turma: number, opcoes: { depois?: number; antes?: number; chamada?: number } = {}) =>
    http.get<MensagemGrupo[]>(`/api/conversas/${query({ turma, ...opcoes })}`),
  enviar: (turma: number, texto: string, extra: { chamada?: number; responde_a?: number | null } = {}) =>
    http.post<MensagemGrupo>('/api/conversas/', { turma, texto, ...extra }),
  /** Mensagem com foto, áudio ou arquivo (e texto opcional de legenda). */
  enviarAnexo(turma: number, anexo: Blob, nome: string, extra: { texto?: string; duracao?: number; responde_a?: number | null } = {}) {
    const form = new FormData()
    form.append('turma', String(turma))
    form.append('anexo', anexo, nome)
    if (extra.texto) form.append('texto', extra.texto)
    if (extra.duracao) form.append('duracao', String(Math.round(extra.duracao * 10) / 10))
    if (extra.responde_a) form.append('responde_a', String(extra.responde_a))
    return http.post<MensagemGrupo>('/api/conversas/', form)
  },
  reagir: (id: number, emoji: string) => http.post<MensagemGrupo>(`/api/conversas/${id}/reagir/`, { emoji }),
  apagar: (id: number) => http.del(`/api/conversas/${id}/`),
  naoLidas: () => http.get<Record<string, number>>('/api/conversas/nao-lidas/'),
}
export interface ResultadoConvite { enviados: string[]; nao_cadastrados: string[]; ja_na_turma: string[] }
export const convitesApi = {
  enviar: (turma: number, emails: string[]) => http.post<ResultadoConvite>(`/api/turmas/${turma}/convidar/`, { emails }),
}
export interface Chamada {
  id: number
  turma: number
  turma_nome: string
  turma_cor: string
  atividade: number | null
  titulo: string
  iniciada_em: string
  encerrada_em: string | null
  ativa: boolean
  professor: boolean
  pessoas: number
}
export interface PessoaChamada { id: number; nome: string; foto: string; professor: boolean; mao: boolean; microfone: boolean; camera: boolean; tela: boolean; entrou_em: string }
export interface SinalRecebido { id: number; de: number; tipo: 'offer' | 'answer' | 'ice' | 'renegociar'; dados: Record<string, unknown> }
export interface EstadoChamada { encerrada: boolean; chamada?: Chamada; eu: number; pessoas: PessoaChamada[]; sinais: SinalRecebido[]; mensagens: MensagemGrupo[] }
export const chamadasApi = {
  abertas: (turma?: number) => http.get<Chamada[]>(`/api/chamadas/${query({ turma })}`),
  obter: (id: number) => http.get<Chamada>(`/api/chamadas/${id}/`),
  abrir: (dados: { turma?: number; atividade?: number; titulo?: string }) => http.post<Chamada>('/api/chamadas/', dados),
  sinal: (id: number, corpo: Record<string, unknown>) => http.post<EstadoChamada>(`/api/chamadas/${id}/sinal/`, corpo),
  sair: (id: number) => http.post(`/api/chamadas/${id}/sair/`, {}),
  abaixarMao: (id: number, usuario: number) => http.post(`/api/chamadas/${id}/abaixar-mao/`, { usuario }),
  encerrar: (id: number) => http.post<Chamada>(`/api/chamadas/${id}/encerrar/`, {}),
}
