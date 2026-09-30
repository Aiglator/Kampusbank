import { defineConfig, env } from 'prisma/config'
import 'dotenv/config'

export default defineConfig({
    schema: '../prisma/schema.prisma',
    migrations: {
        path: '../prisma/migrations',
        seed: 'tsx prisma/seed.ts',
    },
    datasource: {
        url: env('K_BACK_DATABASE_URL'),
    },
})
