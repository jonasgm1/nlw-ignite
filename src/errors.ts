/** Erro de regra de negócio: vira uma resposta HTTP com o status e a mensagem informados. */
export class AppError extends Error {
  constructor(message: string, public readonly statusCode = 400) {
    super(message)
    this.name = 'AppError'
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado.') {
    super(message, 404)
  }
}
