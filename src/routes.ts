import dayjs from 'dayjs'
import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from './lib/prisma'

export async function appRoutes(app: FastifyInstance) {
  // Cria um novo hábito
  app.post('/habits', async (request, reply) => {
    const createHabitBody = z.object({
      title: z.string().min(1),
      weekDays: z.array(z.number().int().min(0).max(6)).min(1),
    })

    const { title, weekDays } = createHabitBody.parse(request.body)

    const today = dayjs().startOf('day').toDate()

    await prisma.habit.create({
      data: {
        title,
        created_at: today,
        weekDays: {
          create: [...new Set(weekDays)].map((weekDay) => ({ week_day: weekDay })),
        },
      },
    })

    return reply.status(201).send()
  })

  // Hábitos possíveis e completados em um dia
  app.get('/day', async (request) => {
    const getDayParams = z.object({
      date: z.coerce.date(),
    })

    const { date } = getDayParams.parse(request.query)

    const parsedDate = dayjs(date).startOf('day')
    const weekDay = parsedDate.get('day')

    const possibleHabits = await prisma.habit.findMany({
      where: {
        created_at: { lte: date },
        weekDays: { some: { week_day: weekDay } },
      },
    })

    const day = await prisma.day.findUnique({
      where: { date: parsedDate.toDate() },
      include: { dayHabits: true },
    })

    const completedHabits = day?.dayHabits.map((dayHabit) => dayHabit.habit_id) ?? []

    return { possibleHabits, completedHabits }
  })

  // Marca/desmarca um hábito como completo no dia de hoje
  app.patch('/habits/:id/toggle', async (request, reply) => {
    const toggleHabitParams = z.object({
      id: z.string().uuid(),
    })

    const { id } = toggleHabitParams.parse(request.params)

    const habit = await prisma.habit.findUnique({ where: { id } })

    if (!habit) {
      return reply.status(404).send({ message: 'Habit not found.' })
    }

    const today = dayjs().startOf('day').toDate()

    let day = await prisma.day.findUnique({ where: { date: today } })

    if (!day) {
      day = await prisma.day.create({ data: { date: today } })
    }

    const dayHabit = await prisma.dayHabit.findUnique({
      where: { day_id_habit_id: { day_id: day.id, habit_id: id } },
    })

    if (dayHabit) {
      await prisma.dayHabit.delete({ where: { id: dayHabit.id } })
    } else {
      await prisma.dayHabit.create({ data: { day_id: day.id, habit_id: id } })
    }

    return reply.status(204).send()
  })

  // Resumo: para cada dia registrado, quantos hábitos eram possíveis e quantos foram completados
  app.get('/summary', async () => {
    const days = await prisma.day.findMany({
      orderBy: { date: 'asc' },
      include: { dayHabits: true },
    })

    const habits = await prisma.habit.findMany({
      include: { weekDays: true },
    })

    return days.map((day) => {
      const weekDay = dayjs(day.date).get('day')

      const amount = habits.filter(
        (habit) =>
          habit.created_at <= day.date &&
          habit.weekDays.some((habitWeekDay) => habitWeekDay.week_day === weekDay),
      ).length

      return {
        id: day.id,
        date: day.date,
        completed: day.dayHabits.length,
        amount,
      }
    })
  })
}
