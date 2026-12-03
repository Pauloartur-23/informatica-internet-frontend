# Sala · frontend

Sala de aula virtual: qualquer pessoa cria uma conta e uma turma, passa o código e lança materiais, tarefas e provas.
Feito em **Vue 3 + Vite + TypeScript + Pinia + GSAP**, a partir do `template-frontend-vue`.

```bash
cp .env.example .env.local   # VITE_API_URL aponta para o backend Django
npm install
npm run dev                  # http://localhost:5173
npm run build                # vue-tsc + vite build
```

O backend fica em `informatica-internet-backend`. Ele precisa liberar a origem do front em `FRONTEND_URLS`.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Nome, menu, rodapé e motion do site | `src/config/site.ts` |
| Cor de acento, fundo e fontes | `src/styles/tokens.css` (troque só as primitivas `--ink-*`, `--paper-*`, `--signal-*`) |
| Textos da página inicial | `src/data/content.ts` |
| Fotos (capas das turmas e página inicial) | `src/data/capas.ts` |
| Chamadas à API | `src/api/sala.ts` (tipos e funções) e `src/api/http.ts` (JWT e renovação do token) |

## Telas

| Rota | Tela |
|---|---|
| `/` | Página inicial |
| `/entrar`, `/cadastro` | Acesso |
| `/turmas` | Minhas turmas: criar turma ou entrar com código |
| `/convite/:codigo` | Link de convite: entra na turma direto |
| `/turmas/:id` | Mural da turma |
| `/turmas/:id/atividades` | Atividades por tópico |
| `/turmas/:id/pessoas` | Professores e alunos |
| `/turmas/:id/ajustes` | Ajustes (só professores) |
| `/perfil` | Nome e tema |

## Regras visuais

- Tema escuro por padrão; acento azul-tinta usado só no que pede ação. **Sem verde** em nenhum lugar (as cores das turmas também não têm verde).
- Títulos em Bricolage Grotesque, destaques em Instrument Serif itálica, rótulos em JetBrains Mono.
- Componentes usam só os tokens de papel (`--color-*`).
