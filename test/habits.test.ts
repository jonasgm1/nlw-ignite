import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../src/lib/prisma'
import { createHabit, createTestApp, resetDatabase, setToday } from './helpers'

const app = createTestApp()

// 2026-12-07 é uma segunda-feira
beforeEach(async () => {
  await resetDatabase()
  setToday('2026-12-07')
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(async () => {
  await app.close()
  await prisma.$disconnect()
})

describe('Hábitos', () => {
  it('cria um hábito e normaliza os dias da semana', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/habits',
      payload: { title: '  Meditar  ', weekDays: [3, 1, 1] },
    })

    expect(response.statusCode).toBe(201)
    expect(response.json().habit).toMatchObject({
      title: 'Meditar',
      createdAt: '2026-12-07',
      weekDays: [1, 3],
    })
  })

  it('rejeita hábito sem título ou sem dias', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/habits',
      payload: { title: '', weekDays: [] },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().issues).toHaveLength(2)
  })

  it('lista, detalha, edita e remove', async () => {
    const habit = await createHabit(app, 'Ler', [1])

    const list = await app.inject({ method: 'GET', url: '/habits' })
    expect(list.json().habits).toHaveLength(1)

    const updated = await app.inject({
      method: 'PUT',
      url: `/habits/${habit.id}`,
      payload: { title: 'Ler 20 páginas', weekDays: [0, 6] },
    })
    expect(updated.json().habit).toMatchObject({ title: 'Ler 20 páginas', weekDays: [0, 6] })

    const removed = await app.inject({ method: 'DELETE', url: `/habits/${habit.id}` })
    expect(removed.statusCode).toBe(204)

    const detail = await app.inject({ method: 'GET', url: `/habits/${habit.id}` })
    expect(detail.statusCode).toBe(404)
  })

  it('remove o histórico junto com o hábito', async () => {
    const habit = await createHabit(app, 'Ler', [1])
    await app.inject({ method: 'PATCH', url: `/habits/${habit.id}/toggle` })

    await app.inject({ method: 'DELETE', url: `/habits/${habit.id}` })

    expect(await prisma.dayHabit.count()).toBe(0)
  })
})

describe('Marcar hábito como feito', () => {
  it('alterna entre completo e não completo', async () => {
    const habit = await createHabit(app, 'Água', [0, 1, 2, 3, 4, 5, 6])
    const url = `/habits/${habit.id}/toggle`

    const first = await app.inject({ method: 'PATCH', url })
    expect(first.json()).toEqual({ date: '2026-12-07', completed: true })

    const second = await app.inject({ method: 'PATCH', url })
    expect(second.json()).toEqual({ date: '2026-12-07', completed: false })
  })

  it('permite completar uma data passada, mas não o futuro nem antes da criação', async () => {
    setToday('2026-12-01')
    const habit = await createHabit(app, 'Água', [0, 1, 2, 3, 4, 5, 6])
    setToday('2026-12-07')
    const url = `/habits/${habit.id}/toggle`

    const past = await app.inject({ method: 'PATCH', url, payload: { date: '2026-12-03' } })
    expect(past.json().completed).toBe(true)

    const future = await app.inject({ method: 'PATCH', url, payload: { date: '2026-12-08' } })
    expect(future.statusCode).toBe(400)

    const beforeCreation = await app.inject({ method: 'PATCH', url, payload: { date: '2026-11-30' } })
    expect(beforeCreation.statusCode).toBe(400)
  })

  it('recusa um dia da semana fora da programação', async () => {
    const habit = await createHabit(app, 'Treinar', [2]) // só terça
    const response = await app.inject({ method: 'PATCH', url: `/habits/${habit.id}/toggle` })

    expect(response.statusCode).toBe(400)
  })

  it('responde 404 para hábito inexistente e 400 para ID inválido', async () => {
    const notFound = await app.inject({
      method: 'PATCH',
      url: '/habits/00000000-0000-4000-8000-000000000000/toggle',
    })
    expect(notFound.statusCode).toBe(404)

    const invalid = await app.inject({ method: 'PATCH', url: '/habits/abc/toggle' })
    expect(invalid.statusCode).toBe(400)
  })
})
