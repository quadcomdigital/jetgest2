
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    try {
        console.log('Testing Database Connection...')
        await prisma.$connect()
        console.log('✅ Connection Successful')

        const count = await prisma.user.count()
        console.log(`✅ User count: ${count}`)

        const users = await prisma.user.findMany({ select: { name: true, role: true } })
        console.log('✅ Users found:', users)

        const tableCount = await prisma.table.count()
        console.log(`✅ Table count: ${tableCount}`)

        const settings = await prisma.settings.findFirst()
        console.log(`✅ Settings found: ${!!settings}`)

    } catch (e) {
        console.error('❌ Database Connection Failed:', e)
        process.exit(1)
    } finally {
        await prisma.$disconnect()
    }
}

main()
