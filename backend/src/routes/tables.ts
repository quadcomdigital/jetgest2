import { Elysia } from 'elysia'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { updateTableSchema } from '../schemas/table.schema'

export const tablesRoutes = new Elysia({ prefix: '/api/tables' })
    .use(requireRole(['WAITER', 'SHOP_MANAGER', 'SUPER_ADMIN']))
    
    // Get all tables
    .get('/', async () => {
        return prisma.table.findMany({
            orderBy: { number: 'asc' }
        })
    })

    // Get single table
    .get('/:id', async ({ params }) => {
        return prisma.table.findUnique({
            where: { id: params.id },
            include: {
                orders: {
                    where: { status: 'PENDING' },
                    include: { items: { include: { product: true } } }
                }
            }
        })
    })

    // Update table
    .patch('/:id', async ({ params, body, server, set }) => {
        try {
            const data = updateTableSchema.parse(body)
            const table = await prisma.table.update({
                where: { id: params.id },
                data: {
                    ...(data.number !== undefined && { number: data.number }),
                    ...(data.status && { status: data.status }),
                    ...(data.capacity !== undefined && { capacity: data.capacity }),
                    ...(data.floor !== undefined && { floor: data.floor }),
                    ...(data.x !== undefined && { x: data.x }),
                    ...(data.y !== undefined && { y: data.y })
                }
            })

            server?.publish('tables', JSON.stringify({ type: 'TABLE_UPDATED', table }))

            return table
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === 'P2025') {
                    set.status = 404
                    return { error: 'Table not found' }
                }
                if (error.code === 'P2002') {
                    set.status = 409
                    return { error: 'Table number must be unique' }
                }
            }
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid table data' }
        }
    })
