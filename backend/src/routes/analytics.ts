import { Elysia } from 'elysia'
import { prisma } from '../lib/prisma'
import { startOfDay, startOfWeek, startOfMonth, startOfYear, subDays, format } from 'date-fns'
import { requireRole } from '../middleware/auth'

export const analyticsRoutes = new Elysia({ prefix: '/api/analytics' })
    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))
    .get('/dashboard', async ({ query }) => {
        const period = (query.period as string) || 'today'
        const now = new Date()
        let startDate = startOfDay(now)

        // Determine date range
        switch (period) {
            case 'week':
                startDate = startOfWeek(now, { weekStartsOn: 1 }) // Monday
                break
            case 'month':
                startDate = startOfMonth(now)
                break
            case 'year':
                startDate = startOfYear(now)
                break
            case 'today':
            default:
                startDate = startOfDay(now)
                break
        }

        // 1. Fetch Orders for the period
        const orders = await prisma.order.findMany({
            where: {
                createdAt: { gte: startDate },
                status: { in: ['COMPLETED', 'REFUNDED'] }
            },
            include: {
                items: {
                    include: { product: true }
                }
            }
        })

        // Filter valid orders (completed)
        const validOrders = orders.filter(o => o.status === 'COMPLETED')

        // 2. Calculate KPI
        const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0)
        const totalOrders = validOrders.length
        const averageTicket = totalOrders > 0 ? totalRevenue / totalOrders : 0

        // 3. Top Products
        const productSales: Record<string, number> = {}
        validOrders.forEach(order => {
            order.items.forEach(item => {
                if (item.product) {
                    const name = item.product.name
                    productSales[name] = (productSales[name] || 0) + item.quantity
                }
            })
        })

        const topProducts = Object.entries(productSales)
            .map(([name, quantity]) => ({ name, quantity }))
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5)

        // 4. Chart Data (Sales over time)
        // For 'today': hours. For 'week': days. For 'month': days.
        const chartData = []

        if (period === 'today') {
            // Hourly breakdown
            for (let i = 0; i < 24; i++) {
                const hourSum = validOrders
                    .filter(o => o.createdAt.getHours() === i)
                    .reduce((sum, o) => sum + o.total, 0)
                chartData.push({ label: `${i}:00`, value: hourSum })
            }
        } else if (period === 'week' || period === 'month') {
            // Daily breakdown
            // Create map of days
            const dayMap = new Map<string, number>()
            validOrders.forEach(o => {
                const day = format(o.createdAt, 'dd/MM')
                dayMap.set(day, (dayMap.get(day) || 0) + o.total)
            })

            // Fill missing days? For simplicity return what we have or a fixed range.
            // Let's just return the aggregated data ordered by date.
            // (Simplified for this iteration, strictly validOrders derived)
            // Better: Generate all days in range
            let current = startDate
            while (current <= now) {
                const dayKey = format(current, 'dd/MM')
                const val = dayMap.get(dayKey) || 0
                chartData.push({ label: dayKey, value: val })
                current = new Date(current.getTime() + 24 * 60 * 60 * 1000)
            }
        } else {
            // Month breakdown for Year
            for (let i = 0; i < 12; i++) {
                const monthSum = validOrders
                    .filter(o => o.createdAt.getMonth() === i)
                    .reduce((sum, o) => sum + o.total, 0)
                chartData.push({ label: `${i + 1}`, value: monthSum })
            }
        }

        return {
            totalRevenue,
            totalOrders,
            averageTicket,
            topProducts,
            chartData
        }
    })

    .get('/kitchen-stats', async () => {
        // Fetch all order items from the last 30 days that have been ready
        const thirtyDaysAgo = subDays(new Date(), 30)

        const items = await prisma.orderItem.findMany({
            where: {
                readyAt: { not: null },
                createdAt: { gte: thirtyDaysAgo }
            },
            include: {
                product: {
                    include: { category: true }
                }
            }
        })

        if (items.length === 0) {
            return {
                avgPrepTime: 0,
                categoryStats: [],
                hourlyPeaks: []
            }
        }

        // 1. Overall Average Prep Time (minutes)
        const totalPrepTime = items.reduce((sum, item) => {
            const prep = (item.readyAt!.getTime() - item.createdAt.getTime()) / 60000
            return sum + prep
        }, 0)
        const avgPrepTime = totalPrepTime / items.length

        // 2. Prep Time by Category
        const catMap: Record<string, { total: number, count: number }> = {}
        items.forEach((item) => {
            const catName = item.product?.category?.name || 'Altro'
            const prep = (item.readyAt!.getTime() - item.createdAt.getTime()) / 60000
            if (!catMap[catName]) catMap[catName] = { total: 0, count: 0 }
            catMap[catName].total += prep
            catMap[catName].count++
        })

        const categoryStats = Object.entries(catMap).map(([name, data]) => ({
            name,
            avgTime: data.total / data.count,
            count: data.count
        })).sort((a, b) => b.avgTime - a.avgTime)

        // 3. Hourly Peaks (when is the most volume?)
        const hourMap: Record<number, number> = {}
        items.forEach((item: any) => {
            const hour = item.createdAt.getHours()
            hourMap[hour] = (hourMap[hour] || 0) + 1
        })

        const hourlyPeaks = Object.entries(hourMap).map(([hour, count]) => ({
            hour: parseInt(hour),
            count
        })).sort((a, b) => b.count - a.count).slice(0, 5)

        return {
            avgPrepTime,
            categoryStats,
            hourlyPeaks
        }
    })
