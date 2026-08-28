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

  async function createAuthenticatedUser() {
    const createUserResponse = await request(app.server).post('/users').send({
      name: 'John Doe',
      email: 'john@example.com',
    })

    const cookies = createUserResponse.headers['set-cookie']

    return { cookies }
  }

  it('should be able to create a new meal', async () => {
    const { cookies } = await createAuthenticatedUser()

    const response = await request(app.server)
      .post('/meals')
      .set('Cookie', cookies)
      .send({
        name: 'Breakfast',
        description: 'Oatmeal and fruit',
        date_time: '2026-08-28T08:00:00.000Z',
        is_on_diet: true,
      })

    expect(response.status).toBe(201)
  })
})
