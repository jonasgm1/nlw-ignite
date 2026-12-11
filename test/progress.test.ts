import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../src/lib/prisma'
import { createHabit, createTestApp, resetDatabase, setToday } from './helpers'

const app = createTestApp()

beforeEach(async () => {
  await resetDatabase()
  setToday('2026-12-01') // terça-feira
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(async () => {
  await app.close()
  await prisma.$disconnect()
})

async function toggle(id: string, date: string) {
  await app.inject({ method: 'PATCH', url: `/habits/${id}/toggle`, payload: { date } })
}

describe('Dia, resumo e estatísticas', () => {
  it('GET /day mostra só os hábitos programados para a data', async () => {
    const water = await createHabit(app, 'Água', [0, 1, 2, 3, 4, 5, 6])
    await createHabit(app, 'Treinar', [1, 3, 5]) // não vale terça
    await toggle(water.id, '2026-12-01')

    const response = await app.inject({ method: 'GET', url: '/day?date=2026-12-01' })

    expect(response.json().possibleHabits.map((h: { title: string }) => h.title)).toEqual(['Água'])
    expect(response.json().completedHabits).toEqual([water.id])
  })

  it('GET /day valida o formato da data', async () => {
    const response = await app.inject({ method: 'GET', url: '/day?date=2026-02-30' })
    expect(response.statusCode).toBe(400)
  })

  it('GET /summary filtra por intervalo', async () => {
    const water = await createHabit(app, 'Água', [0, 1, 2, 3, 4, 5, 6])
    setToday('2026-12-05')
    for (const day of ['2026-12-01', '2026-12-03', '2026-12-05']) await toggle(water.id, day)

    const response = await app.inject({ method: 'GET', url: '/summary?from=2026-12-02&to=2026-12-05' })

    expect(response.json().summary).toEqual([
      { date: '2026-12-03', completed: 1, amount: 1 },
      { date: '2026-12-05', completed: 1, amount: 1 },
    ])
  })

  it('GET /stats calcula sequência atual, recorde e taxa de conclusão', async () => {
    const water = await createHabit(app, 'Água', [0, 1, 2, 3, 4, 5, 6])
    setToday('2026-12-08')

    // dias 1, 2, 3 perfeitos | 4 falhou | 5, 6, 7 perfeitos | hoje (8) ainda em aberto
    for (const day of ['01', '02', '03', '05', '06', '07']) await toggle(water.id, `2026-12-${day}`)

    const response = await app.inject({ method: 'GET', url: '/stats' })

    expect(response.json().stats).toEqual({
      totalHabits: 1,
      currentStreak: 3,
      longestStreak: 3,
      perfectDays: 6,
      completionRate: 0.86, // 6 de 7 dias encerrados
    })
  })
})
