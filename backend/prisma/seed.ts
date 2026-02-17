import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('🌱 Seeding database...')

    // 1. USERS - Staff iniziale
    const users = [
        { name: 'Admin', pin: '0000', role: 'SUPER_ADMIN' as const, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin' },
        { name: 'Manager', pin: '1111', role: 'SHOP_MANAGER' as const, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=manager' },
        { name: 'Mario Cameriere', pin: '1234', role: 'WAITER' as const, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=mario' },
        { name: 'Lucia Cameriera', pin: '5678', role: 'WAITER' as const, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=lucia' },
        { name: 'Chef Luigi', pin: '9999', role: 'KITCHEN' as const, avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=luigi' }
    ]

    for (const user of users) {
        await prisma.user.upsert({
            where: { pin: user.pin },
            update: {},
            create: user
        })
    }
    console.log('✅ Users seeded')

    // 2. CATEGORIES
    const categories = ['ANTIPASTI', 'PRIMI', 'SECONDI', 'CONTORNI', 'DESSERT', 'BEVANDE']
    for (const name of categories) {
        await prisma.category.upsert({
            where: { name },
            update: {},
            create: { name }
        })
    }
    console.log('✅ Categories seeded')

    // 3. TABLES - 12 tavoli
    for (let i = 1; i <= 12; i++) {
        await prisma.table.upsert({
            where: { number: i },
            update: {},
            create: {
                number: i,
                capacity: i <= 4 ? 4 : (i <= 8 ? 6 : 8),
                x: ((i - 1) % 4) * 120 + 20,
                y: Math.floor((i - 1) / 4) * 120 + 20
            }
        })
    }
    console.log('✅ Tables seeded')

    // 4. SETTINGS
    await prisma.settings.upsert({
        where: { id: 'default' },
        update: {},
        create: {
            id: 'default',
            printerName: 'Epson TM-T20',
            printerIp: '192.168.1.200',
            paperWidth: '80mm',
            headerText: 'SmartPOS Restaurant',
            footerText: 'Grazie e Arrivederci!',
            autoPrintKitchen: true
        }
    })
    console.log('✅ Settings seeded')

    // 5. SAMPLE PRODUCTS (optional demo data)
    const categories_db = await prisma.category.findMany()
    const getCategoryId = (name: string) => categories_db.find(c => c.name === name)?.id || categories_db[0].id

    const sampleProducts = [
        { name: 'Bruschetta Classica', price: 6.00, categoryId: getCategoryId('ANTIPASTI'), defaultCourse: 'ANTIPASTI' as const },
        { name: 'Spaghetti Carbonara', price: 12.00, categoryId: getCategoryId('PRIMI'), defaultCourse: 'PRIMI' as const },
        { name: 'Risotto ai Funghi', price: 14.00, categoryId: getCategoryId('PRIMI'), defaultCourse: 'PRIMI' as const },
        { name: 'Cotoletta alla Milanese', price: 16.00, categoryId: getCategoryId('SECONDI'), defaultCourse: 'SECONDI' as const },
        { name: 'Insalata Mista', price: 5.00, categoryId: getCategoryId('CONTORNI'), defaultCourse: 'CONTORNI' as const },
        { name: 'Tiramisù', price: 7.00, categoryId: getCategoryId('DESSERT'), defaultCourse: 'DESSERT' as const },
        { name: 'Acqua Naturale 1L', price: 2.50, categoryId: getCategoryId('BEVANDE'), defaultCourse: 'BEVANDE' as const },
        { name: 'Coca Cola', price: 3.00, categoryId: getCategoryId('BEVANDE'), defaultCourse: 'BEVANDE' as const },
        { name: 'Vino Rosso (calice)', price: 5.00, categoryId: getCategoryId('BEVANDE'), defaultCourse: 'BEVANDE' as const },
        { name: 'Caffè Espresso', price: 1.50, categoryId: getCategoryId('BEVANDE'), defaultCourse: 'BEVANDE' as const }
    ]

    for (const product of sampleProducts) {
        await prisma.product.upsert({
            where: { id: product.name.toLowerCase().replace(/\s+/g, '-') },
            update: {},
            create: {
                ...product,
                id: product.name.toLowerCase().replace(/\s+/g, '-'),
                isAvailable: true,
                modifiers: []
            }
        })
    }
    console.log('✅ Sample products seeded')

    console.log('🎉 Database seeded successfully!')
}

main()
    .catch((e) => {
        console.error('❌ Seed error:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
