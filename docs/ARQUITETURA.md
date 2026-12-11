# Arquitetura e decisões

## Visão geral

```
requisição HTTP
   │
   ▼
src/app.ts ──► routes/  (valida entrada com Zod, chama serviços, monta a resposta)
                 │
                 ▼
              services/ (regras de negócio: programação, resumo, sequências)
                 │
                 ▼
              lib/prisma.ts ──► SQLite (prisma/dev.db)
```

- **`app.ts` separado de `server.ts`**: `buildApp()` monta a aplicação sem abrir
  porta. Os testes usam `app.inject()` do Fastify, que simula requisições
  HTTP sem rede — rápido e sem conflito de porta.
- **Erros centralizados**: rotas e serviços apenas lançam `ZodError`,
  `AppError` ou `NotFoundError`; o `setErrorHandler` em `app.ts` converte tudo
  para `{ message, issues? }` com o status certo. Erros desconhecidos viram
  `500` sem vazar detalhes internos.
- **Variáveis de ambiente validadas** em `env.ts`: o servidor recusa subir com
  configuração inválida em vez de falhar de forma confusa depois.

## Modelo de dados

| Tabela | O que guarda |
|---|---|
| `habits` | O hábito e o dia em que passou a valer (`created_at`). |
| `habit_week_days` | Os dias da semana do hábito (um registro por dia). |
| `days` | Cada data em que algo foi marcado. Única por data. |
| `day_habits` | Hábito X foi feito no dia Y. Único por par (dia, hábito). |

As relações usam `onDelete: Cascade`: excluir um hábito remove seus dias da
semana e seu histórico.

## Datas

Fuso horário é a fonte de bug mais comum em apps de hábito ("marquei hoje, mas
apareceu ontem"). A convenção adotada, implementada em `src/lib/dates.ts`:

1. Na API, um dia é sempre a string `YYYY-MM-DD` — sem hora, sem fuso.
2. No banco, um dia é guardado como **meia-noite UTC** daquela data. O dia da
   semana é calculado em UTC, então `2026-12-07` é segunda em qualquer servidor.
3. **"Hoje"** é a única coisa que depende de fuso: é a data local do servidor,
   controlada pela variável `TZ`.

Comparar dias vira comparação de strings (`"2026-12-07" < "2026-12-08"`).

## Regras de programação

Um hábito está **programado** para uma data quando:

- a data é igual ou posterior ao `created_at` do hábito; **e**
- o dia da semana da data está nos `weekDays` do hábito.

O toggle só aceita datas programadas e não futuras. Isso mantém `completed ≤ amount`
em praticamente todos os casos (a exceção é editar os dias da semana depois de
ter marcado — por isso o cálculo de estatísticas limita `completed` a `amount`).

## Sequências

Calculadas em `src/services/progress.ts` (`getStats`), percorrendo cada dia do
primeiro hábito criado até hoje:

- **Dia perfeito**: tem pelo menos um hábito programado e todos foram feitos.
- **Dias sem nada programado** (ex.: domingo, se nenhum hábito vale no domingo)
  são ignorados: não aumentam nem quebram a sequência.
- **Hoje** só conta se já estiver perfeito. Enquanto o dia não acaba, ele não
  quebra a sequência — você ainda tem tempo de completá-lo.
- `completionRate` considera apenas dias encerrados (e hoje, se já perfeito).

O custo é proporcional a dias × hábitos, o que é desprezível para uso pessoal
(anos de histórico são alguns milhares de iterações).

## Testes

- `test/*.test.ts` testam as rotas de ponta a ponta com um banco SQLite real e
  separado (`prisma/test.db`), recriado a cada execução por `test/global-setup.ts`.
- O relógio é congelado com `vi.setSystemTime` (só o `Date`), para que "hoje"
  seja previsível. O fuso dos testes é fixado em UTC no `vitest.config.mts`.
- Os arquivos rodam em sequência (`fileParallelism: false`) porque dividem o
  mesmo banco.

## Limitações conhecidas

- Não há usuários/autenticação: a API é de uso pessoal, um banco por pessoa.
- Editar os dias da semana de um hábito reescreve como o passado é contado.
- SQLite atende bem uso pessoal; para vários usuários simultâneos, troque o
  `provider` no `schema.prisma` por PostgreSQL e gere novas migrations.
