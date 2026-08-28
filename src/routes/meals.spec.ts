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

  it('should list only the meals belonging to the authenticated user', async () => {
    const { cookies: userACookies } = await createAuthenticatedUser()

    await request(app.server).post('/meals').set('Cookie', userACookies).send({
      name: 'User A meal',
      description: 'Belongs to user A',
      date_time: '2026-08-28T08:00:00.000Z',
      is_on_diet: true,
    })

    const userBResponse = await request(app.server).post('/users').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
    })
    const userBCookies = userBResponse.headers['set-cookie']

    await request(app.server).post('/meals').set('Cookie', userBCookies).send({
      name: 'User B meal',
      description: 'Belongs to user B',
      date_time: '2026-08-28T09:00:00.000Z',
      is_on_diet: false,
    })

    const listResponse = await request(app.server)
      .get('/meals')
      .set('Cookie', userACookies)

    expect(listResponse.status).toBe(200)
    expect(listResponse.body.meals).toHaveLength(1)
    expect(listResponse.body.meals[0].name).toBe('User A meal')
  })

  it('should be able to view a single meal', async () => {
    const { cookies } = await createAuthenticatedUser()

    await request(app.server).post('/meals').set('Cookie', cookies).send({
      name: 'Breakfast',
      description: 'Oatmeal and fruit',
      date_time: '2026-08-28T08:00:00.000Z',
      is_on_diet: true,
    })

    const listResponse = await request(app.server)
      .get('/meals')
      .set('Cookie', cookies)
    const mealId = listResponse.body.meals[0].id

    const response = await request(app.server)
      .get(`/meals/${mealId}`)
      .set('Cookie', cookies)

    expect(response.status).toBe(200)
    expect(response.body.meal.name).toBe('Breakfast')
  })

  it('should return 404 when viewing a meal that does not exist', async () => {
    const { cookies } = await createAuthenticatedUser()

    const response = await request(app.server)
      .get('/meals/8ff8fb87-3b0f-4a3f-8f3e-000000000000')
      .set('Cookie', cookies)

    expect(response.status).toBe(404)
  })

  it('should return 403 when viewing a meal that belongs to another user', async () => {
    const { cookies: userACookies } = await createAuthenticatedUser()

    await request(app.server).post('/meals').set('Cookie', userACookies).send({
      name: 'User A meal',
      description: 'Belongs to user A',
      date_time: '2026-08-28T08:00:00.000Z',
      is_on_diet: true,
    })

    const listResponse = await request(app.server)
      .get('/meals')
      .set('Cookie', userACookies)
    const mealId = listResponse.body.meals[0].id

    const userBResponse = await request(app.server).post('/users').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
    })
    const userBCookies = userBResponse.headers['set-cookie']

    const response = await request(app.server)
      .get(`/meals/${mealId}`)
      .set('Cookie', userBCookies)

    expect(response.status).toBe(403)
  })

  it('should be able to update a meal', async () => {
    const { cookies } = await createAuthenticatedUser()

    await request(app.server).post('/meals').set('Cookie', cookies).send({
      name: 'Breakfast',
      description: 'Oatmeal and fruit',
      date_time: '2026-08-28T08:00:00.000Z',
      is_on_diet: true,
    })

    const listResponse = await request(app.server)
      .get('/meals')
      .set('Cookie', cookies)
    const mealId = listResponse.body.meals[0].id

    const response = await request(app.server)
      .put(`/meals/${mealId}`)
      .set('Cookie', cookies)
      .send({
        name: 'Breakfast (updated)',
        description: 'Oatmeal, fruit and coffee',
        date_time: '2026-08-28T08:30:00.000Z',
        is_on_diet: false,
      })

    expect(response.status).toBe(204)

    const getResponse = await request(app.server)
      .get(`/meals/${mealId}`)
      .set('Cookie', cookies)

    expect(getResponse.body.meal.name).toBe('Breakfast (updated)')
    expect(getResponse.body.meal.is_on_diet).toBe(0)
  })

  it('should return 403 when updating a meal that belongs to another user', async () => {
    const { cookies: userACookies } = await createAuthenticatedUser()

    await request(app.server).post('/meals').set('Cookie', userACookies).send({
      name: 'User A meal',
      description: 'Belongs to user A',
      date_time: '2026-08-28T08:00:00.000Z',
      is_on_diet: true,
    })

    const listResponse = await request(app.server)
      .get('/meals')
      .set('Cookie', userACookies)
    const mealId = listResponse.body.meals[0].id

    const userBResponse = await request(app.server).post('/users').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
    })
    const userBCookies = userBResponse.headers['set-cookie']

    const response = await request(app.server)
      .put(`/meals/${mealId}`)
      .set('Cookie', userBCookies)
      .send({
        name: 'Hijacked',
        description: 'Should not work',
        date_time: '2026-08-28T08:00:00.000Z',
        is_on_diet: false,
      })

    expect(response.status).toBe(403)
  })

  it('should be able to delete a meal', async () => {
    const { cookies } = await createAuthenticatedUser()

    await request(app.server).post('/meals').set('Cookie', cookies).send({
      name: 'Breakfast',
      description: 'Oatmeal and fruit',
      date_time: '2026-08-28T08:00:00.000Z',
      is_on_diet: true,
    })

    const listResponse = await request(app.server)
      .get('/meals')
      .set('Cookie', cookies)
    const mealId = listResponse.body.meals[0].id

    const response = await request(app.server)
      .delete(`/meals/${mealId}`)
      .set('Cookie', cookies)

    expect(response.status).toBe(204)

    const getResponse = await request(app.server)
      .get(`/meals/${mealId}`)
      .set('Cookie', cookies)

    expect(getResponse.status).toBe(404)
  })

  it('should return 403 when deleting a meal that belongs to another user', async () => {
    const { cookies: userACookies } = await createAuthenticatedUser()

    await request(app.server).post('/meals').set('Cookie', userACookies).send({
      name: 'User A meal',
      description: 'Belongs to user A',
      date_time: '2026-08-28T08:00:00.000Z',
      is_on_diet: true,
    })

    const listResponse = await request(app.server)
      .get('/meals')
      .set('Cookie', userACookies)
    const mealId = listResponse.body.meals[0].id

    const userBResponse = await request(app.server).post('/users').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
    })
    const userBCookies = userBResponse.headers['set-cookie']

    const response = await request(app.server)
      .delete(`/meals/${mealId}`)
      .set('Cookie', userBCookies)

    expect(response.status).toBe(403)
  })

  it('should return the diet metrics for the authenticated user', async () => {
    const { cookies } = await createAuthenticatedUser()

    const meals = [
      { name: 'Meal 1', is_on_diet: true, date_time: '2026-08-28T06:00:00.000Z' },
      { name: 'Meal 2', is_on_diet: true, date_time: '2026-08-28T09:00:00.000Z' },
      { name: 'Meal 3', is_on_diet: false, date_time: '2026-08-28T12:00:00.000Z' },
      { name: 'Meal 4', is_on_diet: true, date_time: '2026-08-28T15:00:00.000Z' },
      { name: 'Meal 5', is_on_diet: true, date_time: '2026-08-28T18:00:00.000Z' },
      { name: 'Meal 6', is_on_diet: true, date_time: '2026-08-28T21:00:00.000Z' },
    ]

    for (const meal of meals) {
      await request(app.server).post('/meals').set('Cookie', cookies).send({
        name: meal.name,
        description: 'test meal',
        date_time: meal.date_time,
        is_on_diet: meal.is_on_diet,
      })
    }

    const response = await request(app.server)
      .get('/meals/metrics')
      .set('Cookie', cookies)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      totalMeals: 6,
      totalMealsOnDiet: 5,
      totalMealsOffDiet: 1,
      bestOnDietSequence: 3,
    })
  })
})
