import { randomUUID } from 'node:crypto'
import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { checkSessionIdExists } from '../middlewares/check-session-id-exists'
import { knex } from '../database'

export async function mealsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', checkSessionIdExists)

  app.post('/', async (request, reply) => {
    const createMealBodySchema = z.object({
      name: z.string(),
      description: z.string(),
      date_time: z.coerce.date(),
      is_on_diet: z.boolean(),
    })

    const { name, description, date_time, is_on_diet } =
      createMealBodySchema.parse(request.body)

    await knex('meals').insert({
      id: randomUUID(),
      user_id: request.user!.id,
      name,
      description,
      date_time: date_time.toISOString(),
      is_on_diet,
    })

    return reply.status(201).send()
  })

  app.get('/', async (request) => {
    const meals = await knex('meals')
      .where({ user_id: request.user!.id })
      .orderBy('date_time')

    return { meals }
  })

  app.get('/metrics', async (request) => {
    const meals = await knex('meals')
      .where({ user_id: request.user!.id })
      .orderBy('date_time')

    const totalMeals = meals.length
    const totalMealsOnDiet = meals.filter((meal) => meal.is_on_diet).length
    const totalMealsOffDiet = totalMeals - totalMealsOnDiet

    let bestOnDietSequence = 0
    let currentSequence = 0

    for (const meal of meals) {
      if (meal.is_on_diet) {
        currentSequence += 1
        bestOnDietSequence = Math.max(bestOnDietSequence, currentSequence)
      } else {
        currentSequence = 0
      }
    }

    return {
      totalMeals,
      totalMealsOnDiet,
      totalMealsOffDiet,
      bestOnDietSequence,
    }
  })

  app.get('/:mealId', async (request, reply) => {
    const paramsSchema = z.object({ mealId: z.string().uuid() })
    const { mealId } = paramsSchema.parse(request.params)

    const meal = await knex('meals').where({ id: mealId }).first()

    if (!meal) {
      return reply.status(404).send({ error: 'Meal not found.' })
    }

    if (meal.user_id !== request.user!.id) {
      return reply.status(403).send({ error: 'Forbidden.' })
    }

    return { meal }
  })

  app.put('/:mealId', async (request, reply) => {
    const paramsSchema = z.object({ mealId: z.string().uuid() })
    const { mealId } = paramsSchema.parse(request.params)

    const updateMealBodySchema = z.object({
      name: z.string(),
      description: z.string(),
      date_time: z.coerce.date(),
      is_on_diet: z.boolean(),
    })

    const { name, description, date_time, is_on_diet } =
      updateMealBodySchema.parse(request.body)

    const meal = await knex('meals').where({ id: mealId }).first()

    if (!meal) {
      return reply.status(404).send({ error: 'Meal not found.' })
    }

    if (meal.user_id !== request.user!.id) {
      return reply.status(403).send({ error: 'Forbidden.' })
    }

    await knex('meals').where({ id: mealId }).update({
      name,
      description,
      date_time: date_time.toISOString(),
      is_on_diet,
    })

    return reply.status(204).send()
  })

  app.delete('/:mealId', async (request, reply) => {
    const paramsSchema = z.object({ mealId: z.string().uuid() })
    const { mealId } = paramsSchema.parse(request.params)

    const meal = await knex('meals').where({ id: mealId }).first()

    if (!meal) {
      return reply.status(404).send({ error: 'Meal not found.' })
    }

    if (meal.user_id !== request.user!.id) {
      return reply.status(403).send({ error: 'Forbidden.' })
    }

    await knex('meals').where({ id: mealId }).delete()

    return reply.status(204).send()
  })
}
