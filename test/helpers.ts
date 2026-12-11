import { vi } from 'vitest'
import { buildApp } from '../src/app'
import { prisma } from '../src/lib/prisma'

export async function resetDatabase() {
  await prisma.$transaction([
    prisma.dayHabit.deleteMany(),
    prisma.habitWeekDays.deleteMany(),
    prisma.day.deleteMany(),
    prisma.habit.deleteMany(),
  ])
}

/** Congela o relógio (só o Date) para o meio-dia do dia informado. */
export function setToday(day: string) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${day}T12:00:00Z`))
}

export function createTestApp() {
  return buildApp({ logger: false })
}

export async function createHabit(
  app: ReturnType<typeof buildApp>,
  title: string,
  weekDays: number[],
): Promise<{ id: string }> {
  const response = await app.inject({ method: 'POST', url: '/habits', payload: { title, weekDays } })
  return response.json().habit
}
