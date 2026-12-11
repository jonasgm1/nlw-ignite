import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { dayStringSchema, toDayDate, todayString, weekDayOf } from '../lib/dates'
import { prisma } from '../lib/prisma'
import { habitWithWeekDays, isHabitScheduledOn, presentHabit } from '../services/habits'
import { getStats, getSummary } from '../services/progress'

export async function daysRoutes(app: FastifyInstance) {
  // Hábitos programados e completados em um dia (padrão: hoje)
  app.get('/day', async (request) => {
    const { date = todayString() } = z
      .object({ date: dayStringSchema.optional() })
      .parse(request.query)

    const dayDate = toDayDate(date)
    const weekDay = weekDayOf(dayDate)

    const [habits, day] = await Promise.all([
      prisma.habit.findMany({ ...habitWithWeekDays, orderBy: { title: 'asc' } }),
      prisma.day.findUnique({ where: { date: dayDate }, include: { dayHabits: true } }),
    ])

    const possibleHabits = habits.filter((habit) => isHabitScheduledOn(habit, dayDate, weekDay))
    const completedHabits = day?.dayHabits.map((dh) => dh.habit_id) ?? []

    return {
      date,
      possibleHabits: possibleHabits.map(presentHabit),
      completedHabits,
    }
  })

  // Resumo por dia (para o mapa de calor)
  app.get('/summary', async (request) => {
    const { from, to } = z
      .object({ from: dayStringSchema.optional(), to: dayStringSchema.optional() })
      .refine((q) => !q.from || !q.to || q.from <= q.to, '"from" deve ser anterior ou igual a "to".')
      .parse(request.query)

    return { summary: await getSummary({ from, to }) }
  })

  // Sequências e taxa de conclusão
  app.get('/stats', async () => {
    return { stats: await getStats() }
  })
}
