# Referência da API

URL base local: `http://localhost:3333`. Todas as requisições e respostas usam JSON.

## Convenções

- **Datas** são sempre strings `YYYY-MM-DD` (ex.: `2026-12-11`), sem horário.
- **Hoje** é calculado no fuso definido pela variável `TZ` do servidor.
- **Dias da semana** são números: `0` domingo, `1` segunda, `2` terça, `3` quarta,
  `4` quinta, `5` sexta, `6` sábado.
- **IDs** são UUIDs.

### Formato de um hábito

```json
{
  "id": "7a6b09d1-6c9e-45ea-bdb5-39235f1fad7b",
  "title": "Treinar",
  "createdAt": "2026-12-01",
  "weekDays": [1, 3, 5]
}
```

`createdAt` é o primeiro dia em que o hábito passa a valer.

### Erros

Toda resposta de erro tem `message`; erros de validação trazem também `issues`.

```json
{
  "message": "Informe um título.",
  "issues": [
    { "path": "title", "message": "Informe um título." },
    { "path": "weekDays", "message": "Escolha pelo menos um dia da semana." }
  ]
}
```

| Status | Quando |
|---|---|
| `400` | Corpo/parâmetros inválidos, JSON malformado ou regra de negócio violada. |
| `404` | Hábito ou rota inexistente. |
| `500` | Erro inesperado (detalhes só no log do servidor). |

---

## `GET /health`

Verifica se a API está no ar. → `200 { "status": "ok" }`

## `GET /habits`

Lista todos os hábitos, do mais antigo para o mais novo.

→ `200 { "habits": [Hábito, ...] }`

## `GET /habits/:id`

→ `200 { "habit": Hábito }` · `404` se não existir · `400` se o ID não for UUID.

## `POST /habits`

Cria um hábito que vale **a partir de hoje**.

```json
{ "title": "Treinar", "weekDays": [1, 3, 5] }
```

| Campo | Regras |
|---|---|
| `title` | Obrigatório, 1 a 80 caracteres. Espaços nas pontas são removidos. |
| `weekDays` | Pelo menos um dia de `0` a `6`. Repetidos são ignorados e a lista é ordenada. |

→ `201 { "habit": Hábito }`

## `PUT /habits/:id`

Edita o título, os dias da semana, ou ambos. Envie pelo menos um dos campos
(mesmas regras do `POST`). Os dias enviados **substituem** os atuais.

```json
{ "weekDays": [0, 6] }
```

→ `200 { "habit": Hábito }` · `404` se não existir.

> Alterar os dias da semana muda também como o passado é contado em
> `/summary` e `/stats` (o sistema não guarda o histórico de programação).

## `DELETE /habits/:id`

Exclui o hábito **e todo o histórico dele**. Não há como desfazer.

→ `204` sem corpo · `404` se não existir.

## `PATCH /habits/:id/toggle`

Alterna o hábito entre feito e não feito em um dia. Sem corpo, usa hoje.

```json
{ "date": "2026-12-09" }
```

→ `200`

```json
{ "date": "2026-12-09", "completed": true }
```

`completed` diz o estado **depois** da alternância.

Retorna `400` quando:

- a data está no futuro;
- a data é anterior ao `createdAt` do hábito;
- o dia da semana da data não está nos `weekDays` do hábito.

## `GET /day`

| Query | Padrão | Descrição |
|---|---|---|
| `date` | hoje | Dia a consultar (`YYYY-MM-DD`). |

→ `200`

```json
{
  "date": "2026-12-09",
  "possibleHabits": [Hábito, ...],
  "completedHabits": ["7a6b09d1-6c9e-45ea-bdb5-39235f1fad7b"]
}
```

`possibleHabits` são os hábitos programados para o dia (em ordem alfabética);
`completedHabits` são os IDs dos que foram feitos.

## `GET /summary`

Uma linha para cada dia que tem algum registro, em ordem cronológica.

| Query | Descrição |
|---|---|
| `from` | Opcional. Primeiro dia (inclusive). |
| `to` | Opcional. Último dia (inclusive). Deve ser ≥ `from`. |

→ `200`

```json
{
  "summary": [
    { "date": "2026-12-08", "completed": 2, "amount": 2 },
    { "date": "2026-12-09", "completed": 1, "amount": 3 }
  ]
}
```

`amount` = hábitos programados no dia; `completed` = hábitos feitos.
Dias sem nenhum registro não aparecem (trate-os como `completed: 0`).

## `GET /stats`

→ `200`

```json
{
  "stats": {
    "totalHabits": 3,
    "currentStreak": 6,
    "longestStreak": 6,
    "perfectDays": 14,
    "completionRate": 0.75
  }
}
```

| Campo | Significado |
|---|---|
| `totalHabits` | Quantidade de hábitos cadastrados. |
| `currentStreak` | Dias perfeitos seguidos até agora. |
| `longestStreak` | Maior sequência de dias perfeitos já feita. |
| `perfectDays` | Total de dias perfeitos. |
| `completionRate` | Feitos ÷ programados (de `0` a `1`, duas casas), em todos os dias encerrados. |

Como as sequências são calculadas está explicado em [ARQUITETURA.md](ARQUITETURA.md#sequências).
