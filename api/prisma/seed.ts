import 'dotenv/config'
import { getPrismaClient } from '../src/infrastructure/database/prisma-client'
import { seedPermissions } from '../src/infrastructure/database/seed-system'

async function main(): Promise<void> {
  const db = getPrismaClient()
  await seedPermissions(db)
  console.log('Permissions système alignées.')
}

main()
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    const db = getPrismaClient()
    await db.$disconnect()
  })
