import dayjs from 'dayjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.dayHabit.deleteMany()
  await prisma.habitWeekDays.deleteMany()
  await prisma.day.deleteMany()
  await prisma.habit.deleteMany()

  const firstDate = dayjs().subtract(14, 'day').startOf('day').toDate()

  const water = await prisma.habit.create({
    data: {
      title: 'Beber 2L de água',
      created_at: firstDate,
      weekDays: { create: [0, 1, 2, 3, 4, 5, 6].map((week_day) => ({ week_day })) },
    },
  })

  const exercise = await prisma.habit.create({
    data: {
      title: 'Exercitar-se',
      created_at: firstDate,
      weekDays: { create: [1, 3, 5].map((week_day) => ({ week_day })) },
    },
  })

  await prisma.habit.create({
    data: {
      title: 'Ler 10 páginas',
      created_at: firstDate,
      weekDays: { create: [1, 2, 3, 4, 5].map((week_day) => ({ week_day })) },
    },
  })

  // Alguns dias completados para o resumo não ficar vazio
  for (let i = 1; i <= 5; i++) {
    const date = dayjs().subtract(i, 'day').startOf('day')
    const completed = [water.id]
    if ([1, 3, 5].includes(date.get('day'))) completed.push(exercise.id)

    await prisma.day.create({
      data: {
        date: date.toDate(),
        dayHabits: { create: completed.map((habit_id) => ({ habit_id })) },
      },
    })
  }
}

main()
  .then(() => console.log('Seed concluído.'))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
