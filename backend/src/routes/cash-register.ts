import { Elysia } from 'elysia'
import { prisma } from '../lib/prisma'
import { startOfDay, endOfDay } from 'date-fns'
import { requireRole } from '../middleware/auth'
import { z } from 'zod'

const openRegisterSchema = z.object({
    amount: z.number().min(0, 'Opening amount cannot be negative').default(0),
    notes: z.string().max(500).optional()
})

const closeRegisterSchema = z.object({
    amount: z.number().positive('Closing amount must be positive'),
    notes: z.string().max(500).optional()
})

export const cashRegisterRoutes = new Elysia({ prefix: '/api/cash-register' })
    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))
    .get('/current', async () => {
        const current = await prisma.cashRegister.findFirst({
            where: { status: 'OPEN' },
            orderBy: { openedAt: 'desc' }
        })
        return current
    })

    // Open new register
    .post('/open', async ({ body, set }) => {
        try {
            const data = openRegisterSchema.parse(body)

            // Use transaction to atomically check and create
            const register = await prisma.$transaction(async (tx) => {
                // Check if there's already an open register within transaction
                const existing = await tx.cashRegister.findFirst({
                    where: { status: 'OPEN' }
                })

                if (existing) {
                    throw new Error('A register is already open. Close it before opening a new one.')
                }

                // Atomically create new register
                return tx.cashRegister.create({
                    data: {
                        openingAmount: data.amount,
                        openedBy: data.notes || undefined,
                        status: 'OPEN'
                    }
                })
            })

            return register
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid register opening data' }
        }
    })

    // Close register
    .post('/close', async ({ body, set }) => {
        try {
            const data = closeRegisterSchema.parse(body)

            const current = await prisma.cashRegister.findFirst({
                where: { status: 'OPEN' }
            })

            if (!current) {
                throw new Error('No open register to close.')
            }

            // Calculate totals from orders during this register's session
            const orders = await prisma.order.findMany({
                where: {
                    status: 'COMPLETED',
                    createdAt: {
                        gte: current.openedAt,
                        lte: new Date()
                    }
                }
            })

            const totalCash = orders
                .filter(o => o.paymentMethod === 'CASH')
                .reduce((sum, o) => sum + o.total, 0)

            const totalCard = orders
                .filter(o => o.paymentMethod === 'CARD')
                .reduce((sum, o) => sum + o.total, 0)

            const totalRevenue = totalCash + totalCard
            const totalOrders = orders.length

            // Expected cash = opening + cash sales
            const expectedCash = current.openingAmount + totalCash
            const difference = data.amount - expectedCash

            const closed = await prisma.cashRegister.update({
                where: { id: current.id },
                data: {
                    closedAt: new Date(),
                    closingAmount: data.amount,
                    totalCash,
                    totalCard,
                    totalOrders,
                    totalRevenue,
                    expectedCash,
                    difference,
                    notes: data.notes,
                    status: 'CLOSED'
                }
            })

            return closed
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid register closing data' }
        }
    })

    // Get report for a specific register
    .get('/report/:id', async ({ params }) => {
        const register = await prisma.cashRegister.findUnique({
            where: { id: params.id }
        })

        if (!register) {
            throw new Error('Cash register not found.')
        }

        // Get detailed order breakdown
        const orders = await prisma.order.findMany({
            where: {
                status: 'COMPLETED',
                createdAt: {
                    gte: register.openedAt,
                    lte: register.closedAt || new Date()
                }
            },
            include: {
                items: {
                    include: { product: true }
                }
            },
            orderBy: { createdAt: 'asc' }
        })

        // Category breakdown
        const categoryTotals: Record<string, number> = {}
        orders.forEach(order => {
            order.items.forEach(item => {
                const cat = item.product.categoryId
                const price = (item.variationPrice || item.product.price) * item.quantity
                categoryTotals[cat] = (categoryTotals[cat] || 0) + price
            })
        })

        // Payment method breakdown
        const paymentBreakdown = {
            cash: { count: 0, total: 0 },
            card: { count: 0, total: 0 }
        }

        orders.forEach(order => {
            if (order.paymentMethod === 'CASH') {
                paymentBreakdown.cash.count++
                paymentBreakdown.cash.total += order.total
            } else if (order.paymentMethod === 'CARD') {
                paymentBreakdown.card.count++
                paymentBreakdown.card.total += order.total
            }
        })

        // Hourly breakdown
        const hourlyTotals: Record<number, number> = {}
        orders.forEach(order => {
            const hour = new Date(order.createdAt).getHours()
            hourlyTotals[hour] = (hourlyTotals[hour] || 0) + order.total
        })

        return {
            register,
            orders: orders.length,
            paymentBreakdown,
            categoryTotals,
            hourlyTotals
        }
    })

    // Get history of closed registers
    .get('/history', async ({ query }) => {
        const limit = Number(query?.limit) || 30

        const registers = await prisma.cashRegister.findMany({
            where: { status: 'CLOSED' },
            orderBy: { closedAt: 'desc' },
            take: limit
        })

        return registers
    })

    // Get today's quick stats (even without opening register)
    .get('/today-stats', async () => {
        const today = new Date()
        const start = startOfDay(today)
        const end = endOfDay(today)

        const orders = await prisma.order.findMany({
            where: {
                status: 'COMPLETED',
                createdAt: { gte: start, lte: end }
            }
        })

        const stats = {
            totalOrders: orders.length,
            totalRevenue: orders.reduce((sum, o) => sum + o.total, 0),
            cashTotal: orders.filter(o => o.paymentMethod === 'CASH').reduce((sum, o) => sum + o.total, 0),
            cardTotal: orders.filter(o => o.paymentMethod === 'CARD').reduce((sum, o) => sum + o.total, 0),
            avgTicket: orders.length > 0 ? orders.reduce((sum, o) => sum + o.total, 0) / orders.length : 0
        }

        return stats
    })
