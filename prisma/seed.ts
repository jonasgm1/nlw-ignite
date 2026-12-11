import { PrismaClient } from '@prisma/client'
import { addDays, toDayDate, todayString, weekDayOf } from '../src/lib/dates'

/**
 * Popula o banco com 3 hábitos e ~30 dias de histórico (determinístico).
 * ATENÇÃO: apaga todos os dados existentes antes.
 */
const prisma = new PrismaClient()

const HISTORY_DAYS = 30

const habits = [
  { title: 'Beber 2L de água', weekDays: [0, 1, 2, 3, 4, 5, 6] },
  { title: 'Treinar', weekDays: [1, 3, 5] },
  { title: 'Ler 10 páginas', weekDays: [1, 2, 3, 4, 5] },
]

async function main() {
  await prisma.$transaction([
    prisma.dayHabit.deleteMany(),
    prisma.habitWeekDays.deleteMany(),
    prisma.day.deleteMany(),
    prisma.habit.deleteMany(),
  ])

  const today = todayString()
  const firstDay = addDays(today, -HISTORY_DAYS)

  const created = []
  for (const habit of habits) {
    created.push(
      await prisma.habit.create({
        data: {
          title: habit.title,
          created_at: toDayDate(firstDay),
          weekDays: { create: habit.weekDays.map((week_day) => ({ week_day })) },
        },
        include: { weekDays: true },
      }),
    )
  }

  // Ontem para trás: completa hábitos seguindo um padrão fixo (alguns dias perfeitos, outros não)
  for (let i = 1; i <= HISTORY_DAYS; i++) {
    const day = addDays(today, -i)
    const date = toDayDate(day)
    const weekDay = weekDayOf(date)

    const scheduled = created.filter((h) => h.weekDays.some((w) => w.week_day === weekDay))
    const done = scheduled.filter((_, index) => (i * 7 + index * 3) % 10 < (i <= 5 ? 10 : 7))

    if (done.length === 0) continue

    await prisma.day.create({
      data: { date, dayHabits: { create: done.map((h) => ({ habit_id: h.id })) } },
    })
  }

  console.log(`Seed concluído: ${created.length} hábitos e histórico de ${HISTORY_DAYS} dias.`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
