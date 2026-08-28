import { Tables } from 'knex/types/tables'

declare module 'fastify' {
  interface FastifyRequest {
    user?: Tables['users']
  }
}
