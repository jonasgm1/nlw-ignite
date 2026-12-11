import 'dotenv/config'
import { buildApp } from './app'
import { env } from './env'

const app = buildApp({ logger: { level: env.LOG_LEVEL } })

app
  .listen({ host: env.HOST, port: env.PORT })
  .then(() => {
    app.log.info(`Constância API rodando em http://localhost:${env.PORT}`)
  })
  .catch((error) => {
    app.log.error(error)
    process.exit(1)
  })
