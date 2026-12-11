import { Prisma } from '@prisma/client'
import { NotFoundError } from '../errors'
import { toDayString } from '../lib/dates'
import { prisma } from '../lib/prisma'

const habitWithWeekDays = Prisma.validator<Prisma.HabitArgs>()({
  include: { weekDays: true },
})

export type HabitWithWeekDays = Prisma.HabitGetPayload<typeof habitWithWeekDays>

/** Formato público de um hábito nas respostas da API. */
export function presentHabit(habit: HabitWithWeekDays) {
  return {
    id: habit.id,
    title: habit.title,
    createdAt: toDayString(habit.created_at),
    weekDays: habit.weekDays.map((w) => w.week_day).sort((a, b) => a - b),
  }
}

export async function findHabitOrFail(id: string) {
  const habit = await prisma.habit.findUnique({ where: { id }, ...habitWithWeekDays })

  if (!habit) {
    throw new NotFoundError('Hábito não encontrado.')
  }

  return habit
}

/** O hábito vale para a data informada? (já existia e cai num dia da semana programado) */
export function isHabitScheduledOn(habit: HabitWithWeekDays, date: Date, weekDay: number) {
  return habit.created_at <= date && habit.weekDays.some((w) => w.week_day === weekDay)
}

export { habitWithWeekDays }
