import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AppError } from '../errors'
import { dayStringSchema, toDayDate, todayString, weekDayOf } from '../lib/dates'
import { prisma } from '../lib/prisma'
import {
  findHabitOrFail,
  habitWithWeekDays,
  isHabitScheduledOn,
  presentHabit,
} from '../services/habits'

const titleSchema = z.string().trim().min(1, 'Informe um título.').max(80, 'Máximo de 80 caracteres.')
const weekDaysSchema = z
  .array(z.number().int().min(0).max(6))
  .min(1, 'Escolha pelo menos um dia da semana.')
  .transform((days) => [...new Set(days)].sort((a, b) => a - b))

const idParams = z.object({ id: z.string().uuid('ID inválido.') })

export async function habitsRoutes(app: FastifyInstance) {
  // Lista todos os hábitos
  app.get('/habits', async () => {
    const habits = await prisma.habit.findMany({
      ...habitWithWeekDays,
      orderBy: [{ created_at: 'asc' }, { title: 'asc' }],
    })

    return { habits: habits.map(presentHabit) }
  })

  // Detalha um hábito
  app.get('/habits/:id', async (request) => {
    const { id } = idParams.parse(request.params)
    return { habit: presentHabit(await findHabitOrFail(id)) }
  })

  // Cria um hábito, válido a partir de hoje
  app.post('/habits', async (request, reply) => {
    const body = z.object({ title: titleSchema, weekDays: weekDaysSchema }).parse(request.body)

    const habit = await prisma.habit.create({
      data: {
        title: body.title,
        created_at: toDayDate(todayString()),
        weekDays: { create: body.weekDays.map((week_day) => ({ week_day })) },
      },
      ...habitWithWeekDays,
    })

    return reply.status(201).send({ habit: presentHabit(habit) })
  })

  // Edita título e/ou dias da semana
  app.put('/habits/:id', async (request) => {
    const { id } = idParams.parse(request.params)
    const body = z
      .object({ title: titleSchema.optional(), weekDays: weekDaysSchema.optional() })
      .refine((b) => b.title !== undefined || b.weekDays !== undefined, 'Envie title e/ou weekDays.')
      .parse(request.body)

    await findHabitOrFail(id)

    const habit = await prisma.$transaction(async (tx) => {
      if (body.weekDays) {
        await tx.habitWeekDays.deleteMany({ where: { habit_id: id } })
      }

      return tx.habit.update({
        where: { id },
        data: {
          title: body.title,
          weekDays: body.weekDays
            ? { create: body.weekDays.map((week_day) => ({ week_day })) }
            : undefined,
        },
        ...habitWithWeekDays,
      })
    })

    return { habit: presentHabit(habit) }
  })

  // Remove um hábito e todo o seu histórico
  app.delete('/habits/:id', async (request, reply) => {
    const { id } = idParams.parse(request.params)
    await findHabitOrFail(id)
    await prisma.habit.delete({ where: { id } })
    return reply.status(204).send()
  })

  // Marca/desmarca o hábito como feito (hoje, ou numa data passada)
  app.patch('/habits/:id/toggle', async (request) => {
    const { id } = idParams.parse(request.params)
    const { date = todayString() } = z
      .object({ date: dayStringSchema.optional() })
      .parse(request.body ?? {})

    if (date > todayString()) {
      throw new AppError('Não é possível completar um hábito no futuro.')
    }

    const habit = await findHabitOrFail(id)
    const dayDate = toDayDate(date)

    if (!isHabitScheduledOn(habit, dayDate, weekDayOf(dayDate))) {
      throw new AppError('Este hábito não está programado para esta data.')
    }

    const day = await prisma.day.upsert({
      where: { date: dayDate },
      create: { date: dayDate },
      update: {},
    })

    const where = { day_id_habit_id: { day_id: day.id, habit_id: id } }
    const existing = await prisma.dayHabit.findUnique({ where })

    if (existing) {
      await prisma.dayHabit.delete({ where })
    } else {
      await prisma.dayHabit.create({ data: { day_id: day.id, habit_id: id } })
    }

    return { date, completed: !existing }
  })
}
