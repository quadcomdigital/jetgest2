import { Elysia, t } from 'elysia'
import { prisma } from '../lib/prisma'
import { generateReceipt, generateSplitReceipt, generateKitchenTicket } from '../lib/receipt-generator'
import { sendToPrinter } from '../lib/printer'
import { requireRole } from '../middleware/auth'
import { log } from '../lib/logger'

export const printRoutes = new Elysia({ prefix: '/api/print' })
    .use(requireRole(['WAITER', 'SHOP_MANAGER', 'SUPER_ADMIN', 'KITCHEN']))
    
    // Print kitchen ticket
    .post('/kitchen-ticket', async ({ body }) => {
        const order = await prisma.order.findUnique({
            where: { id: body.orderId },
            include: {
                items: {
                    include: { product: { include: { printArea: true } } }
                }
            }
        })

        if (!order) {
            return { error: 'Order not found' }
        }

        // Group items by print area
        const itemsByArea: Record<string, any[]> = {}
        for (const item of order.items) {
            const areaId = item.product.printAreaId || 'none'
            const areaName = item.product.printArea?.name || 'Cucina'
            if (!itemsByArea[areaId]) {
                itemsByArea[areaId] = []
            }
            itemsByArea[areaId].push({ ...item, areaName })
        }

        const printResults = []

        // Generate ticket for each area
        for (const [areaId, items] of Object.entries(itemsByArea)) {
            if (areaId === 'none') continue // Skip items without area

            const area = await prisma.printArea.findUnique({ where: { id: areaId } })
            if (!area || !area.isActive) continue

            const ticketContent = generateKitchenTicket(area.name, order, items)

            // Log the print
            await prisma.printLog.create({
                data: {
                    orderId: order.id,
                    type: 'KITCHEN',
                    areaName: area.name,
                    content: ticketContent
                }
            })

            // Send to printer
            try {
                if (area.printerIp && area.printerName) {
                    await sendToPrinter(area.printerName, area.printerIp, ticketContent)
                    printResults.push({ area: area.name, status: 'sent' })
                } else {
                    printResults.push({ area: area.name, status: 'skipped_no_config' })
                }
            } catch (e: unknown) {
                const errorMessage = e instanceof Error ? e.message : 'Unknown error'
                log.error(`Failed to print to ${area.name}:`, e)
                printResults.push({ area: area.name, status: 'failed', error: errorMessage })
            }
        }

        return { success: true, results: printResults }
    }, {
        body: t.Object({
            orderId: t.String()
        })
    })

    // Print full receipt
    .post('/receipt', async ({ body }) => {
        const order = await prisma.order.findUnique({
            where: { id: body.orderId },
            include: {
                items: { include: { product: true } }
            }
        })

        if (!order) {
            return { error: 'Order not found' }
        }

        const settings = await prisma.settings.findUnique({
            where: { id: 'default' }
        })

        if (!settings) {
            return { success: false, error: 'Settings not configured' }
        }

        const receiptContent = generateReceipt(order, settings)

        // Log the print
        await prisma.printLog.create({
            data: {
                orderId: order.id,
                type: 'RECEIPT',
                content: receiptContent
            }
        })

        // Send
        try {
            if (settings.printerIp && settings.printerName) {
                await sendToPrinter(settings.printerName, settings.printerIp, receiptContent)
            } else {
                return { success: false, error: 'Printer not configured' }
            }
        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : 'Unknown error'
            log.error('Receipt print failed:', e)
            return { success: false, error: 'Print failed: ' + errorMessage }
        }

        return {
            success: true,
            content: receiptContent,
            printerIp: settings.printerIp
        }
    }, {
        body: t.Object({
            orderId: t.String()
        })
    })

    // Print split receipt (selected items)
    .post('/receipt-split', async ({ body }) => {
        const order = await prisma.order.findUnique({
            where: { id: body.orderId },
            include: {
                items: { include: { product: true } }
            }
        })

        if (!order) {
            return { error: 'Order not found' }
        }

        const settings = await prisma.settings.findUnique({
            where: { id: 'default' }
        })

        if (!settings) {
            return { success: false, error: 'Settings not configured' }
        }

        // Filter to selected items
        const selectedItems = order.items.filter(item =>
            body.itemIds.includes(item.id)
        )

        const receiptContent = generateSplitReceipt(
            order,
            settings,
            selectedItems,
            body.splitIndex || 1,
            body.totalSplits || 1
        )

        // Log the print
        await prisma.printLog.create({
            data: {
                orderId: order.id,
                type: 'SPLIT',
                content: receiptContent
            }
        })

        // Send
        try {
            if (settings.printerIp && settings.printerName) {
                await sendToPrinter(settings.printerName, settings.printerIp, receiptContent)
            }
        } catch (e: unknown) {
            const errorMessage = e instanceof Error ? e.message : 'Unknown error'
            log.error('Split print failed:', e)
            return { success: false, error: errorMessage }
        }


        return {
            success: true,
            content: receiptContent,
            printerIp: settings.printerIp
        }
    }, {
        body: t.Object({
            orderId: t.String(),
            itemIds: t.Array(t.String()),
            splitIndex: t.Optional(t.Number()),
            totalSplits: t.Optional(t.Number())
        })
    })

    // Preview (returns HTML for display)
    .get('/preview/:type/:orderId', async ({ params }) => {
        const order = await prisma.order.findUnique({
            where: { id: params.orderId },
            include: {
                items: { include: { product: true } }
            }
        })

        if (!order) {
            return { error: 'Order not found' }
        }

        const settings = await prisma.settings.findUnique({
            where: { id: 'default' }
        })

        let html = `<div class="receipt-preview" style="font-family: monospace; width: 300px; padding: 20px; background: white;">`

        if (params.type === 'receipt') {
            html += `<div style="text-align: center; font-weight: bold; font-size: 18px;">${settings?.headerText || 'RISTORANTE'}</div>`
            html += `<hr/>`
            html += `<div>Tavolo: ${order.tableNumber}</div>`
            html += `<div>Data: ${new Date(order.createdAt).toLocaleString('it-IT')}</div>`
            html += `<hr/>`

            for (const item of order.items) {
                const price = item.variationPrice ?? item.product?.price ?? 0
                html += `<div style="display:flex;justify-content:space-between;">`
                html += `<span>${item.quantity}x ${item.product?.name}${item.variationName ? ` (${item.variationName})` : ''}</span>`
                html += `<span>€${(price * item.quantity).toFixed(2)}</span>`
                html += `</div>`
                if (item.notes) {
                    html += `<div style="color:gray;font-size:12px;margin-left:20px;">→ ${item.notes}</div>`
                }
            }

            html += `<hr/>`
            html += `<div style="text-align:right;font-weight:bold;font-size:20px;">TOTALE: €${order.total?.toFixed(2)}</div>`
            html += `<hr/>`
            html += `<div style="text-align:center;">${settings?.footerText || 'Grazie!'}</div>`
        }

        html += `</div>`

        return { html }
    }, {
        params: t.Object({
            type: t.String(),
            orderId: t.String()
        })
    })

    // Reprint from log
    .post('/reprint/:logId', async ({ params }) => {
        const log = await prisma.printLog.findUnique({
            where: { id: params.logId }
        })

        if (!log) {
            return { error: 'Print log not found' }
        }

        let targetIp = ''
        let targetName = ''
        const settings = await prisma.settings.findUnique({ where: { id: 'default' } }) || {}

        if (log.type === 'KITCHEN' && log.areaName) {
            const area = await prisma.printArea.findFirst({ where: { name: log.areaName } })
            if (area) {
                targetIp = area.printerIp
                targetName = area.printerName
            }
        }

        if (!targetIp) {
            targetIp = (settings as any)?.printerIp
            targetName = (settings as any)?.printerName
        }

        if (targetIp && targetName) {
            try {
                await sendToPrinter(targetName, targetIp, log.content)
            } catch (e: unknown) {
                const errorMessage = e instanceof Error ? e.message : 'Unknown error'
                return { success: false, error: errorMessage }
            }
        } else {
            return { success: false, error: 'No suitable printer found' }
        }

        return {
            success: true,
            content: log.content,
            type: log.type,
            printerIp: targetIp
        }
    }, {
        params: t.Object({
            logId: t.String()
        })
    })

    // Get print logs for an order
    .get('/logs/:orderId', async ({ params }) => {
        const logs = await prisma.printLog.findMany({
            where: { orderId: params.orderId },
            orderBy: { printedAt: 'desc' }
        })
        return logs
    }, {
        params: t.Object({
            orderId: t.String()
        })
    })

export default printRoutes
