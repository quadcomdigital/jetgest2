import { Elysia, t } from 'elysia'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'

export const printAreasRoutes = new Elysia({ prefix: '/api/print-areas' })
    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))
    // Get all print areas
    .get('/', async () => {
        const areas = await prisma.printArea.findMany({
            orderBy: { sortOrder: 'asc' },
            include: {
                _count: {
                    select: { products: true }
                }
            }
        })
        return areas
    })

    // Create print area
    .post('/', async ({ body }) => {
        const area = await prisma.printArea.create({
            data: {
                name: body.name,
                printerName: body.printerName,
                printerIp: body.printerIp,
                paperWidth: body.paperWidth || '80mm',
                isActive: body.isActive ?? true,
                sortOrder: body.sortOrder || 0
            }
        })
        return area
    }, {
        body: t.Object({
            name: t.String(),
            printerName: t.String(),
            printerIp: t.String(),
            paperWidth: t.Optional(t.String()),
            isActive: t.Optional(t.Boolean()),
            sortOrder: t.Optional(t.Number())
        })
    })

    // Update print area
    .patch('/:id', async ({ params, body }) => {
        const area = await prisma.printArea.update({
            where: { id: params.id },
            data: body
        })
        return area
    }, {
        params: t.Object({
            id: t.String()
        }),
        body: t.Object({
            name: t.Optional(t.String()),
            printerName: t.Optional(t.String()),
            printerIp: t.Optional(t.String()),
            paperWidth: t.Optional(t.String()),
            isActive: t.Optional(t.Boolean()),
            sortOrder: t.Optional(t.Number())
        })
    })

    // Delete print area
    .delete('/:id', async ({ params }) => {
        // First remove the relation from products
        await prisma.product.updateMany({
            where: { printAreaId: params.id },
            data: { printAreaId: null }
        })
        // Then delete the area
        await prisma.printArea.delete({
            where: { id: params.id }
        })
        return { success: true }
    }, {
        params: t.Object({
            id: t.String()
        })
    })

    // Reorder print areas
    .post('/reorder', async ({ body }) => {
        const updates = body.order.map((id: string, index: number) =>
            prisma.printArea.update({
                where: { id },
                data: { sortOrder: index }
            })
        )
        await prisma.$transaction(updates)
        return { success: true }
    }, {
        body: t.Object({
            order: t.Array(t.String())
        })
    })

    // Health check for printers
    .get('/health', async () => {
        const areas = await prisma.printArea.findMany({
            where: { isActive: true }
        })

        const healthStatus: Record<string, 'ONLINE' | 'OFFLINE'> = {}

        const checkPrinter = (ip: string): Promise<'ONLINE' | 'OFFLINE'> => {
            return new Promise((resolve) => {
                const socket = new (require('net').Socket)()
                socket.setTimeout(2000) // 2 second timeout

                socket.on('connect', () => {
                    socket.destroy()
                    resolve('ONLINE')
                })

                socket.on('timeout', () => {
                    socket.destroy()
                    resolve('OFFLINE')
                })

                socket.on('error', () => {
                    socket.destroy()
                    resolve('OFFLINE')
                })

                socket.connect(9100, ip) // Default ESC/POS port is 9100
            })
        }

        const results = await Promise.all(
            areas.map(async (area) => ({
                id: area.id,
                status: await checkPrinter(area.printerIp)
            }))
        )

        results.forEach(res => {
            healthStatus[res.id] = res.status
        })

        return healthStatus
    })

export default printAreasRoutes
