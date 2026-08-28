import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { app } from './app'

describe('App bootstrap', () => {
  beforeAll(async () => {
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should respond 404 for an unknown route', async () => {
    const response = await request(app.server).get('/unknown-route')

    expect(response.status).toBe(404)
  })
})
