# Constância 🔥

**API para acompanhar hábitos diários**: você cadastra hábitos, escolhe em que
dias da semana cada um vale, marca o que fez e acompanha sua **sequência de dias
perfeitos**, seu recorde e sua taxa de conclusão.

Projeto de **Jonas Lucas**. Nasceu de um exercício do NLW Setup (Rocketseat) e
foi reescrito com regras de negócio, rotas e testes próprios — veja
[o que mudou](CHANGELOG.md).

| | |
|---|---|
| **Linguagem** | TypeScript (Node.js 18+) |
| **Servidor** | [Fastify](https://fastify.dev) |
| **Banco** | [Prisma](https://www.prisma.io) + SQLite (um arquivo local, sem instalar nada) |
| **Validação** | [Zod](https://zod.dev) |
| **Testes** | [Vitest](https://vitest.dev) |

## Funcionalidades

- CRUD completo de hábitos (criar, listar, detalhar, editar, excluir).
- Marcar/desmarcar um hábito como feito **hoje ou em um dia passado** (esqueceu de marcar ontem? sem problema).
- Visão do dia: o que estava programado e o que foi feito.
- Resumo por dia, com filtro de período — pronto para desenhar um mapa de calor.
- Estatísticas: **sequência atual**, **maior sequência**, dias perfeitos e taxa de conclusão.
- Regras que evitam dados incoerentes: não dá para completar no futuro, antes de o hábito existir ou num dia da semana fora da programação.
- Datas no formato `YYYY-MM-DD` com fuso configurável — sem "dia que escorrega" por causa de UTC.
- Mensagens de erro em português e respostas de erro padronizadas.

---

## Passo a passo para rodar

### 1. Pré-requisitos

- **Node.js 18 ou mais recente** (vem com o `npm`) — <https://nodejs.org>
- **Git**

Confira as versões:

```bash
node -v
```

```bash
npm -v
```

### 2. Baixe o projeto

```bash
git clone https://github.com/jonasgm1/nlw-ignite.git
```

```bash
cd nlw-ignite
```

### 3. Instale as dependências

```bash
npm install
```

### 4. Configure o ambiente

Copie o arquivo de exemplo (se o `.env` já existir, pode pular):

```bash
cp .env.example .env
```

Abra o `.env` e ajuste se quiser:

| Variável | Padrão | Para que serve |
|---|---|---|
| `DATABASE_URL` | `file:./dev.db` | Onde fica o banco SQLite (relativo à pasta `prisma/`). |
| `TZ` | `America/Sao_Paulo` | Fuso usado para decidir que dia é "hoje". **Use o seu.** |
| `HOST` | `0.0.0.0` | Endereço em que o servidor escuta. |
| `PORT` | `3333` | Porta do servidor. |
| `LOG_LEVEL` | `info` | Quantidade de log (`silent` desliga). |

### 5. Crie o banco de dados

```bash
npm run db:migrate
```

Isso cria o arquivo `prisma/dev.db`, aplica as migrations e, na primeira vez,
já popula o banco com dados de exemplo (3 hábitos e 30 dias de histórico).

### 6. (Opcional) Recarregue os dados de exemplo

> ⚠️ Apaga tudo o que estiver no banco.

```bash
npm run db:seed
```

### 7. Rode os testes

Os testes usam um banco separado (`prisma/test.db`), então seus dados ficam intactos.

```bash
npm run check
```

O esperado é o TypeScript sem erros e todos os testes passando.

### 8. Inicie o servidor

```bash
npm run dev
```

O log mostra `Constância API rodando em http://localhost:3333`. O modo `dev`
reinicia sozinho a cada arquivo salvo; para rodar sem isso, use `npm start`.

### 9. Use a API

Em outro terminal, confira se está no ar:

```bash
curl http://localhost:3333/health
```

Crie um hábito para segunda, quarta e sexta:

```bash
curl -X POST http://localhost:3333/habits -H "Content-Type: application/json" -d '{"title": "Treinar", "weekDays": [1, 3, 5]}'
```

Veja o que está programado para hoje (copie um `id` da resposta):

```bash
curl http://localhost:3333/day
```

Marque o hábito como feito hoje:

```bash
curl -X PATCH http://localhost:3333/habits/COLE_O_ID_AQUI/toggle
```

Veja suas estatísticas:

```bash
curl http://localhost:3333/stats
```

> 💡 Usa VS Code? Instale a extensão **REST Client** e abra [`requests.http`](requests.http):
> todas as rotas estão lá, prontas para clicar em *Send Request*.
> Para ver e editar os dados num painel visual: `npm run db:studio`.

---

## Rotas

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/health` | Verifica se a API está no ar. |
| `GET` | `/habits` | Lista os hábitos. |
| `GET` | `/habits/:id` | Detalha um hábito. |
| `POST` | `/habits` | Cria um hábito (vale a partir de hoje). |
| `PUT` | `/habits/:id` | Edita título e/ou dias da semana. |
| `DELETE` | `/habits/:id` | Exclui o hábito e o histórico dele. |
| `PATCH` | `/habits/:id/toggle` | Marca/desmarca como feito (hoje ou `{ "date": "YYYY-MM-DD" }`). |
| `GET` | `/day?date=YYYY-MM-DD` | Hábitos programados e feitos no dia (padrão: hoje). |
| `GET` | `/summary?from=&to=` | Feitos × programados por dia, com período opcional. |
| `GET` | `/stats` | Sequência atual, recorde, dias perfeitos e taxa de conclusão. |

Exemplos de requisição e resposta, códigos de erro e regras de cada rota estão em
**[docs/API.md](docs/API.md)**. As decisões de projeto (datas, sequências,
organização do código) estão em **[docs/ARQUITETURA.md](docs/ARQUITETURA.md)**.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor em modo desenvolvimento (recarrega sozinho). |
| `npm start` | Servidor sem recarregamento. |
| `npm test` | Roda os testes uma vez. |
| `npm run test:watch` | Testes em modo observação. |
| `npm run typecheck` | Verifica os tipos do TypeScript. |
| `npm run check` | `typecheck` + `test` — rode antes de cada commit. |
| `npm run db:migrate` | Cria/atualiza o banco a partir do `schema.prisma`. |
| `npm run db:seed` | Recria os dados de exemplo (apaga os atuais). |
| `npm run db:reset` | Apaga o banco, reaplica as migrations e roda o seed. |
| `npm run db:studio` | Abre o Prisma Studio no navegador. |

## Estrutura

```
prisma/
  schema.prisma        modelos: Habit, HabitWeekDays, Day, DayHabit
  migrations/          histórico de alterações do banco
  seed.ts              dados de exemplo
src/
  server.ts            ponto de entrada: carrega o .env e abre a porta
  app.ts               monta o Fastify: CORS, rotas e tratamento de erros
  env.ts               valida as variáveis de ambiente
  errors.ts            erros de negócio (AppError, NotFoundError)
  lib/dates.ts         convenção de datas (YYYY-MM-DD, fuso, dia da semana)
  lib/prisma.ts        conexão com o banco
  routes/habits.ts     rotas de hábitos e do toggle
  routes/days.ts       /day, /summary e /stats
  services/habits.ts   regras e formatação de hábitos
  services/progress.ts resumo e cálculo de sequências
test/                  testes de ponta a ponta das rotas (Vitest)
docs/                  documentação detalhada
requests.http          coleção de requisições para o REST Client
```

## Problemas comuns

| Sintoma | Solução |
|---|---|
| `Environment variable not found: DATABASE_URL` | Falta o `.env` — passo 4. |
| `The table main.habits does not exist` | Rode `npm run db:migrate` — passo 5. |
| `EADDRINUSE: address already in use :::3333` | Porta ocupada: feche o outro processo ou rode `PORT=3334 npm run dev`. |
| "Hoje" aparece como ontem ou amanhã | Ajuste `TZ` no `.env` para o seu fuso e reinicie o servidor. |
| `Este hábito não está programado para esta data.` | O dia da semana não está nos `weekDays` do hábito, ou a data é anterior à criação dele. |
| Quero começar do zero | `npm run db:reset` |

## Contribuindo

1. Crie um branch a partir do `main`.
2. Faça a alteração e, se mexer no banco, rode `npm run db:migrate -- --name descricao_da_mudanca`.
3. Rode `npm run check` e garanta que tudo passa.
4. Registre a mudança no [CHANGELOG.md](CHANGELOG.md) e abra o pull request.

> Este repositório **não usa GitHub Actions** (desativado de propósito para não
> consumir a cota). Toda verificação é feita localmente com `npm run check`.

## Licença

ISC © Jonas Lucas
