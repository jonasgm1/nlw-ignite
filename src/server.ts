import Fastify from 'fastify'
import cors from '@fastify/cors'
import { ZodError } from 'zod'
import { appRoutes } from './routes'

const app = Fastify()

app.register(cors)
app.register(appRoutes)

app.setErrorHandler((error, _request, reply) => {
  if (error instanceof ZodError) {
    return reply.status(400).send({ message: 'Validation error.', issues: error.format() })
  }

  console.error(error)
  return reply.status(500).send({ message: 'Internal server error.' })
})

const port = Number(process.env.PORT ?? 3333)

app
  .listen({ port, host: '0.0.0.0' })
  .then(() => {
    console.log(`HTTP server running on http://localhost:${port}`)
  })
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
