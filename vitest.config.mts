import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Banco separado para os testes: o de desenvolvimento nunca é tocado
    env: { DATABASE_URL: 'file:./test.db', NODE_ENV: 'test', TZ: 'UTC' },
    globalSetup: ['./test/global-setup.ts'],
    fileParallelism: false,
  },
})
