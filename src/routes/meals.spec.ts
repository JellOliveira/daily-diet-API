import { execSync } from 'node:child_process'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from '../app'

describe('Meals routes', () => {
  beforeAll(async () => {
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  beforeEach(() => {
    execSync('npm run knex migrate:rollback -- --all')
    execSync('npm run knex migrate:latest')
  })

  it('should return 401 when there is no session cookie', async () => {
    const response = await request(app.server).get('/meals')

    expect(response.status).toBe(401)
  })
})
