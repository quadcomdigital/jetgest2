import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

const SALT_ROUNDS = 12

async function migratePin(plainPin: string): Promise<{ hash: string; salt: string }> {
  if (!/^\d{4}$/.test(plainPin)) {
    throw new Error(`Invalid PIN format: ${plainPin}`)
  }

  const salt = await bcrypt.genSalt(SALT_ROUNDS)
  const hash = await bcrypt.hash(plainPin, salt)

  return { hash, salt }
}

async function main() {
  try {
    console.log('Starting PIN migration...')

    // Get all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        pin: true,
        pinHash: true
      }
    })

    console.log(`Found ${users.length} users`)

    let migratedCount = 0
    let skippedCount = 0

    // Migrate each user
    for (const user of users) {
      if (user.pinHash) {
        console.log(`⏭️  Skipping ${user.name} - already migrated`)
        skippedCount++
        continue
      }

      if (!user.pin) {
        console.log(`⚠️  Skipping ${user.name} - no PIN found`)
        skippedCount++
        continue
      }

      try {
        const { hash, salt } = await migratePin(user.pin)

        await prisma.user.update({
          where: { id: user.id },
          data: {
            pinHash: hash,
            pinSalt: salt
          }
        })

        console.log(`✅ Migrated ${user.name} (PIN: ${user.pin})`)
        migratedCount++
      } catch (e) {
        console.error(`❌ Failed to migrate ${user.name}:`, e)
      }
    }

    console.log(`\nMigration complete:`)
    console.log(`  ✅ Migrated: ${migratedCount}`)
    console.log(`  ⏭️  Skipped: ${skippedCount}`)
    console.log(`  📊 Total: ${users.length}`)

    // Verify migration
    const usersWithoutHash = await prisma.user.findMany({
      where: { pinHash: null },
      select: { id: true, name: true }
    })

    if (usersWithoutHash.length > 0) {
      console.log(`\n⚠️  WARNING: ${usersWithoutHash.length} users still have no PIN hash:`)
      usersWithoutHash.forEach(u => console.log(`   - ${u.name}`))
    } else {
      console.log(`\n✅ All users successfully migrated!`)
    }

  } catch (e) {
    console.error('Migration failed:', e)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
