import { execSync } from 'node:child_process'

// Recria o banco de testes do zero aplicando todas as migrations
export default function setup() {
  execSync('npx prisma migrate reset --force --skip-seed', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  })
}
