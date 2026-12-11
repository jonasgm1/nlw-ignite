import cors from '@fastify/cors'
import Fastify, { FastifyServerOptions } from 'fastify'
import { ZodError } from 'zod'
import { AppError } from './errors'
import { daysRoutes } from './routes/days'
import { habitsRoutes } from './routes/habits'

/** Monta a aplicação sem abrir porta: usada pelo servidor e pelos testes. */
export function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options)

  app.register(cors)

  app.get('/health', async () => ({ status: 'ok' }))
  app.register(habitsRoutes)
  app.register(daysRoutes)

  app.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({ message: 'Rota não encontrada.' })
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        message: error.issues[0]?.message ?? 'Dados inválidos.',
        issues: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      })
    }

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ message: error.message })
    }

    // Erros do próprio Fastify, como JSON malformado
    if (error.statusCode && error.statusCode < 500) {
      return reply.status(error.statusCode).send({ message: error.message })
    }

    request.log.error(error)
    return reply.status(500).send({ message: 'Erro interno do servidor.' })
  })

  return app
}
