import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { z } from 'zod'

dayjs.extend(utc)

/**
 * Convenção de datas do Constância:
 * - Na API, um dia é sempre uma string "YYYY-MM-DD" (sem horário, sem fuso).
 * - No banco, um dia é guardado como meia-noite UTC daquela data.
 * - "Hoje" é a data local do servidor (configure o fuso com a variável TZ).
 * Assim, o mesmo dia nunca "escorrega" para a véspera por causa do fuso horário.
 */

const DATE_FORMAT = 'YYYY-MM-DD'

export const dayStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato YYYY-MM-DD.')
  .refine((value) => dayjs.utc(value, DATE_FORMAT).format(DATE_FORMAT) === value, 'Data inválida.')

/** "YYYY-MM-DD" -> Date (meia-noite UTC) */
export function toDayDate(day: string): Date {
  return dayjs.utc(day).toDate()
}

/** Date (meia-noite UTC) -> "YYYY-MM-DD" */
export function toDayString(date: Date): string {
  return dayjs.utc(date).format(DATE_FORMAT)
}

/** Data de hoje no fuso local do servidor, como "YYYY-MM-DD". */
export function todayString(): string {
  return dayjs().format(DATE_FORMAT)
}

/** Dia da semana (0 = domingo ... 6 = sábado) de uma data no formato do banco. */
export function weekDayOf(date: Date): number {
  return dayjs.utc(date).day()
}

/** Soma (ou subtrai) dias de uma string "YYYY-MM-DD". */
export function addDays(day: string, amount: number): string {
  return dayjs.utc(day).add(amount, 'day').format(DATE_FORMAT)
}
