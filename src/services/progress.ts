import { addDays, toDayDate, toDayString, todayString, weekDayOf } from '../lib/dates'
import { prisma } from '../lib/prisma'
import { HabitWithWeekDays, habitWithWeekDays, isHabitScheduledOn } from './habits'

export interface DaySummary {
  date: string
  /** hábitos completados no dia */
  completed: number
  /** hábitos que estavam programados para o dia */
  amount: number
}

function amountOn(habits: HabitWithWeekDays[], date: Date) {
  const weekDay = weekDayOf(date)
  return habits.filter((habit) => isHabitScheduledOn(habit, date, weekDay)).length
}

/** Resumo de cada dia que tem algum registro, opcionalmente limitado a um intervalo. */
export async function getSummary(range: { from?: string; to?: string } = {}): Promise<DaySummary[]> {
  const [days, habits] = await Promise.all([
    prisma.day.findMany({
      where: {
        date: {
          gte: range.from ? toDayDate(range.from) : undefined,
          lte: range.to ? toDayDate(range.to) : undefined,
        },
      },
      orderBy: { date: 'asc' },
      include: { _count: { select: { dayHabits: true } } },
    }),
    prisma.habit.findMany(habitWithWeekDays),
  ])

  return days.map((day) => ({
    date: toDayString(day.date),
    completed: day._count.dayHabits,
    amount: amountOn(habits, day.date),
  }))
}

/**
 * Estatísticas gerais. Um "dia perfeito" é um dia com pelo menos um hábito programado
 * em que todos foram completados. Dias sem hábitos programados não quebram a sequência.
 * O dia de hoje só conta se já estiver perfeito (ainda dá tempo de completá-lo).
 */
export async function getStats() {
  const habits = await prisma.habit.findMany(habitWithWeekDays)
  const today = todayString()

  if (habits.length === 0) {
    return { totalHabits: 0, currentStreak: 0, longestStreak: 0, perfectDays: 0, completionRate: 0 }
  }

  const days = await prisma.day.findMany({
    include: { _count: { select: { dayHabits: true } } },
  })
  const completedByDate = new Map(days.map((d) => [toDayString(d.date), d._count.dayHabits]))

  const firstDay = toDayString(
    habits.reduce((min, h) => (h.created_at < min ? h.created_at : min), habits[0].created_at),
  )

  let longestStreak = 0
  let runningStreak = 0
  let perfectDays = 0
  let totalAmount = 0
  let totalCompleted = 0

  for (let day = firstDay; day <= today; day = addDays(day, 1)) {
    const amount = amountOn(habits, toDayDate(day))
    if (amount === 0) continue

    const completed = Math.min(completedByDate.get(day) ?? 0, amount)
    const isPerfect = completed >= amount

    if (day !== today || isPerfect) {
      totalAmount += amount
      totalCompleted += completed
    }

    if (isPerfect) {
      perfectDays++
      runningStreak++
      longestStreak = Math.max(longestStreak, runningStreak)
    } else if (day !== today) {
      runningStreak = 0
    }
  }

  return {
    totalHabits: habits.length,
    currentStreak: runningStreak,
    longestStreak,
    perfectDays,
    completionRate: totalAmount === 0 ? 0 : Math.round((totalCompleted / totalAmount) * 100) / 100,
  }
}
