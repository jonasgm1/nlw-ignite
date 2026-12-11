# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [2.0.0] — 2026-12-11

Projeto renomeado para **Constância** e reescrito com identidade própria.

### Adicionado
- Rotas `GET /habits`, `GET /habits/:id`, `PUT /habits/:id` e `DELETE /habits/:id`.
- `GET /stats` com sequência atual, maior sequência, dias perfeitos e taxa de conclusão.
- `GET /health`.
- Toggle em datas passadas (`{ "date": "YYYY-MM-DD" }`).
- Filtro de período em `/summary` (`from`, `to`).
- Validação das variáveis de ambiente (`TZ`, `HOST`, `PORT`, `LOG_LEVEL`) e `.env.example`.
- Logs estruturados do Fastify.
- 12 testes automatizados com Vitest e banco separado.
- Documentação: `docs/API.md`, `docs/ARQUITETURA.md`, `requests.http`.
- Seed com 30 dias de histórico.

### Alterado
- **Breaking:** datas passam a ser `YYYY-MM-DD` em toda a API, com o dia de "hoje" definido por `TZ`.
- **Breaking:** respostas embrulhadas em objetos (`{ habit }`, `{ habits }`, `{ summary }`, `{ stats }`);
  hábitos usam `createdAt` (`YYYY-MM-DD`) e trazem `weekDays`.
- **Breaking:** `PATCH /habits/:id/toggle` responde `200 { date, completed }` em vez de `204`.
- `/summary` não expõe mais o ID interno do dia.
- Código organizado em `app`, `routes`, `services` e `lib`.
- Mensagens de erro em português.

### Corrigido
- Não é mais possível marcar hábito no futuro, antes da criação ou fora dos dias programados.
- Excluir um hábito remove o histórico (cascata), sem erro de chave estrangeira.

## [1.0.0] — 2026-12-11

- Primeira versão funcional: criar hábito, ver o dia, marcar/desmarcar hoje e resumo.
