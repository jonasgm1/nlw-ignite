# NLW Setup — Backend do app de hábitos

API HTTP de um rastreador de hábitos, feita na trilha Ignite do NLW Setup.
Você cadastra hábitos, escolhe em quais dias da semana eles valem, marca o que
completou no dia e consulta um resumo do seu progresso.

**Tecnologias:** Node.js, TypeScript, [Fastify](https://fastify.dev),
[Prisma](https://www.prisma.io) (SQLite), [Zod](https://zod.dev) e
[Day.js](https://day.js.org).

---

## Passo a passo para rodar o projeto

### 1. Instale os pré-requisitos

- **Node.js 18 ou mais recente** (inclui o `npm`). Baixe em <https://nodejs.org>.
- **Git**.

Confira no terminal:

```bash
node -v
```

```bash
npm -v
```

> Não é preciso instalar banco de dados: o projeto usa **SQLite**, que é só um
> arquivo (`prisma/dev.db`) criado automaticamente.

### 2. Clone o repositório e entre na pasta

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

### 4. Configure as variáveis de ambiente

O arquivo `.env` precisa existir na raiz com a URL do banco. Se ele não
estiver lá, crie-o com este conteúdo:

```env
DATABASE_URL="file:./dev.db"
```

Opcionalmente, defina `PORT` para mudar a porta do servidor (padrão: `3333`).

### 5. Crie o banco de dados

Este comando aplica as migrations da pasta `prisma/migrations`, cria o arquivo
`prisma/dev.db` e gera o Prisma Client:

```bash
npm run db:migrate
```

> Na primeira execução o Prisma também roda o seed automaticamente.

### 6. (Opcional) Popule o banco com dados de exemplo

Cria três hábitos e alguns dias completados. **Atenção:** apaga os dados que
já existirem no banco.

```bash
npm run db:seed
```

### 7. Inicie o servidor

```bash
npm run dev
```

Você deve ver `HTTP server running on http://localhost:3333`. O modo `dev`
reinicia sozinho quando um arquivo é salvo. Para rodar sem recarregamento
automático, use `npm start`.

### 8. Teste a API

Com o servidor rodando, abra outro terminal e experimente:

```bash
curl -X POST http://localhost:3333/habits -H "Content-Type: application/json" -d '{"title": "Beber 2L de água", "weekDays": [0, 1, 2, 3, 4, 5, 6]}'
```

```bash
curl "http://localhost:3333/day?date=2026-12-11T12:00:00.000Z"
```

```bash
curl http://localhost:3333/summary
```

Para marcar/desmarcar um hábito como feito hoje, pegue o `id` retornado em
`/day` e rode:

```bash
curl -X PATCH http://localhost:3333/habits/COLE_O_ID_AQUI/toggle
```

Para ver e editar os dados num painel visual, rode `npm run db:studio`.

---

## Rotas da API

| Método  | Rota                  | O que faz                                                          |
| ------- | --------------------- | ------------------------------------------------------------------ |
| `POST`  | `/habits`             | Cria um hábito. Resposta `201`.                                    |
| `GET`   | `/day?date=<ISO>`     | Lista os hábitos possíveis na data e os que foram completados.     |
| `PATCH` | `/habits/:id/toggle`  | Marca ou desmarca o hábito como completo **hoje**. Resposta `204`. |
| `GET`   | `/summary`            | Para cada dia registrado: hábitos possíveis (`amount`) e completados (`completed`). |

### `POST /habits`

```json
{
  "title": "Exercitar-se",
  "weekDays": [1, 3, 5]
}
```

`weekDays` usa `0` = domingo, `1` = segunda … `6` = sábado.

### `GET /day?date=2026-12-11T12:00:00.000Z`

```json
{
  "possibleHabits": [
    { "id": "…", "title": "Beber 2L de água", "created_at": "2026-12-01T00:00:00.000Z" }
  ],
  "completedHabits": ["…"]
}
```

### `GET /summary`

```json
[
  { "id": "…", "date": "2026-12-10T00:00:00.000Z", "completed": 1, "amount": 2 }
]
```

### Erros

- Dados inválidos (ex.: `title` vazio ou sem `weekDays`) → `400` com os detalhes da validação.
- Hábito inexistente no `toggle` → `404`.

---

## Scripts disponíveis

| Comando              | Descrição                                        |
| -------------------- | ------------------------------------------------ |
| `npm run dev`        | Servidor em modo desenvolvimento (recarrega sozinho). |
| `npm start`          | Servidor sem recarregamento automático.          |
| `npm run typecheck`  | Verifica os tipos do TypeScript.                 |
| `npm run db:migrate` | Cria/atualiza o banco a partir do `schema.prisma`. |
| `npm run db:seed`    | Popula o banco com dados de exemplo.             |
| `npm run db:studio`  | Abre o Prisma Studio no navegador.               |

## Estrutura

```
prisma/
  schema.prisma   # modelos: Habit, HabitWeekDays, Day, DayHabit
  migrations/     # histórico do banco
  seed.ts         # dados de exemplo
src/
  server.ts       # cria o servidor Fastify, CORS e tratamento de erros
  routes.ts       # rotas da API
  lib/prisma.ts   # conexão com o banco
```

## Problemas comuns

- **`Environment variable not found: DATABASE_URL`** → falta o arquivo `.env` (passo 4).
- **`The table main.habits does not exist`** → rode `npm run db:migrate` (passo 5).
- **`EADDRINUSE: address already in use :::3333`** → a porta está ocupada; feche o
  outro processo ou rode com outra porta: `PORT=3334 npm run dev`.
- **Quero zerar o banco** → `npx prisma migrate reset` (apaga tudo e roda o seed).

## Validação

Não há CI neste repositório (o GitHub Actions está desativado de propósito).
Antes de enviar mudanças, rode localmente:

```bash
npm run typecheck
```
