import { knex as setupKnex, Knex } from 'knex'
import configFile from '../knexfile'

export const config: Knex.Config = configFile

export const knex = setupKnex(config)
