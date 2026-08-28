import { execSync } from 'node:child_process'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from '../app'

describe('Users routes', () => {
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

  it('should be able to create a new user and receive a session cookie', async () => {
    const response = await request(app.server).post('/users').send({
      name: 'John Doe',
      email: 'john@example.com',
    })

    expect(response.status).toBe(201)
    expect(response.headers['set-cookie']).toBeDefined()
  })

  it('should reuse the existing user when the request already has a valid session cookie', async () => {
    const firstResponse = await request(app.server).post('/users').send({
      name: 'John Doe',
      email: 'john@example.com',
    })

    const cookies = firstResponse.headers['set-cookie']

    const secondResponse = await request(app.server)
      .post('/users')
      .set('Cookie', cookies)
      .send({
        name: 'John Doe',
        email: 'john@example.com',
      })

    expect(secondResponse.status).toBe(201)
  })

  it('should return 400 when name or email is missing', async () => {
    const response = await request(app.server).post('/users').send({
      name: 'John Doe',
    })

    expect(response.status).toBe(400)
  })
})
