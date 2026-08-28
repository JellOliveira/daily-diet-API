import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // All spec files share one SQLite test database via execSync migrations
    // in beforeEach; running test files in parallel races those migrations.
    fileParallelism: false,
  },
})
