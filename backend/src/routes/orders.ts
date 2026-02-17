import { Elysia } from 'elysia'
import { z } from 'zod'
import { prisma } from '../lib/prisma'
import { deductIngredientsForOrder } from './ingredients'
import { generateReceipt, generateKitchenTicket } from '../lib/receipt-generator'
import { sendToPrinter } from '../lib/printer'
import { requireRole } from '../middleware/auth'
import { VerifiedOrderItem } from '../types'
import { createOrderSchema, updateOrderSchema, addOrderItemsSchema } from '../schemas/order.schema'

async function triggerKitchenPrint(orderId: string) {
    try {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                items: {
                    include: { product: { include: { printArea: true } } }
                }
            }
        })

        if (!order) return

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

        // Generate ticket for each area
        for (const [areaId, items] of Object.entries(itemsByArea)) {
            if (areaId === 'none') continue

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

            if (area.printerIp && area.printerName) {
                await sendToPrinter(area.printerName, area.printerIp, ticketContent)
            }
        }
    } catch (e) {
        console.error('Trigger Kitchen Print Error:', e)
    }
}

export const ordersRoutes = new Elysia({ prefix: '/api/orders' })
    .use(requireRole(['WAITER', 'SHOP_MANAGER', 'SUPER_ADMIN', 'KITCHEN']))
    
    // Get all orders
    .get('/', async ({ query }) => {
        const { status, tableId, limit = '50' } = query

        // Validate status if provided
        const validStatuses = ['PENDING', 'READY', 'COMPLETED', 'AWAITING_PAYMENT', 'REFUNDED']
        const validStatus = status && validStatuses.includes(status) ? status : undefined

        return prisma.order.findMany({
            where: {
                ...(validStatus && { status: validStatus as any }),
                ...(tableId && { tableId })
            },
            include: {
                items: { include: { product: true } },
                table: true
            },
            orderBy: { createdAt: 'desc' },
            take: parseInt(limit)
        })
    })

    // Get orders for kitchen (sent to kitchen, not completed)
    .get('/kitchen', async () => {
        return prisma.order.findMany({
            where: {
                status: { in: ['PENDING', 'READY'] },
                items: { some: { isSentToKitchen: true } }
            },
            include: {
                items: {
                    where: { isSentToKitchen: true },
                    include: { product: true },
                    orderBy: { id: 'asc' }
                },
                table: true
            },
            orderBy: { createdAt: 'asc' } // Oldest first
        })
    })

    // Get takeaway orders
    .get('/takeaway', async () => {
        return prisma.order.findMany({
            where: {
                isTakeaway: true,
                status: { in: ['PENDING', 'READY'] }
            },
            include: {
                items: { include: { product: true } }
            },
            orderBy: { pickupTime: 'asc' } // Order by pickup time
        })
    })

    // Get single order
    .get('/:id', async ({ params }) => {
        return prisma.order.findUnique({
            where: { id: params.id },
            include: {
                items: { include: { product: true } },
                table: true,
                payments: true
            }
        })
    })

    // Create order
    .post('/', async ({ body, server, set }) => {
        try {
            const data = createOrderSchema.parse(body)
            const inputItems = data.items || []

            // Verify items and calculate total
            let verifiedItems: VerifiedOrderItem[] = []
            let calculatedTotal = 0

            if (inputItems.length > 0) {
                const productIds = inputItems.map((i: any) => i.productId)
                const products = await prisma.product.findMany({
                    where: { id: { in: productIds } },
                    include: { variations: true }
                })

                verifiedItems = inputItems.map((item: any): any => {
                    const product = products.find(p => p.id === item.productId)
                    if (!product) throw new Error(`Product not found: ${item.productId}`)

                    let price = product.price
                    let variationPrice = undefined

                    if (item.variationName) {
                        const variation = product.variations.find(v => v.name === item.variationName)
                        if (variation) {
                            price = variation.price
                            variationPrice = variation.price
                        }
                    }

                    calculatedTotal += price * item.quantity

                    return {
                        productId: item.productId,
                        quantity: item.quantity,
                        course: item.course || product.defaultCourse || 'ALTRO',
                        selectedModifiers: item.selectedModifiers || [],
                        variationName: item.variationName,
                        variationPrice: variationPrice,
                        notes: item.notes,
                        isSentToKitchen: false,
                        isReadyToServe: false
                    }
                })
            }

            const order = await prisma.$transaction(async (tx) => {
                // Atomically mark table as occupied (fixes race condition)
                if (data.tableId) {
                    const occupiedCount = await tx.table.updateMany({
                        where: {
                            id: data.tableId,
                            status: { not: 'OCCUPATO' }  // Only update if NOT occupied
                        },
                        data: { status: 'OCCUPATO' }
                    })

                    if (occupiedCount.count === 0) {
                        throw new Error('Table already occupied. Use "Add items" to add products.')
                    }
                }

                const newOrder = await tx.order.create({
                    data: {
                        tableId: data.tableId,
                        tableNumber: data.tableNumber,
                        customerName: data.customerName,
                        isTakeaway: data.isTakeaway || false,
                        pickupTime: data.pickupTime ? new Date(data.pickupTime) : null,
                        guests: data.guests,
                        total: calculatedTotal,
                        notes: data.notes,
                        status: data.status || 'PENDING',
                        paymentMethod: data.paymentMethod,
                        items: {
                            create: verifiedItems.map(item => ({
                                productId: item.productId,
                                quantity: item.quantity,
                                course: item.course || 'ALTRO',
                                selectedModifiers: item.selectedModifiers,
                                variationName: item.variationName,
                                variationPrice: item.variationPrice,
                                notes: item.notes
                            })) as any
                        }
                    },
                    include: { items: { include: { product: true } }, table: true, payments: true }
                })

                // Auto-occupy table
                if (data.tableId) {
                    await tx.table.update({
                        where: { id: data.tableId },
                        data: { status: 'OCCUPATO', seatedAt: new Date() }
                    })
                }

                // Auto-deduct ingredients if order is COMPLETED from start
                if (data.status === 'COMPLETED') {
                    await deductIngredientsForOrder(newOrder.id, tx)
                }

                return newOrder
            })

            // Trigger Kitchen Print if there are items to print
            if (verifiedItems.length > 0) {
                triggerKitchenPrint(order.id)
            }

            // Auto-open cash register if order is COMPLETED and none is open
            if (data.status === 'COMPLETED') {
                const openRegister = await prisma.cashRegister.findFirst({
                    where: { status: 'OPEN' }
                })
                if (!openRegister) {
                    // Auto-open with 0 opening amount
                    await prisma.cashRegister.create({
                        data: {
                            openingAmount: 0,
                            status: 'OPEN',
                            openedBy: 'Auto'
                        }
                    })
                }
            }

            // Notify with specific type for kitchen sound
            const eventType = data.isTakeaway ? 'NEW_TAKEAWAY_ORDER' : 'NEW_TABLE_ORDER'
            server?.publish('orders', JSON.stringify({ type: eventType, order }))

            return order
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid order data' }
        }
    })

    // Update order
    .patch('/:id', async ({ params, body, server, set }) => {
        try {
            const data = updateOrderSchema.parse(body)

            // Security Check: Is the order in a closed register?
            const currentOrder = await prisma.order.findUnique({
                where: { id: params.id },
                select: { createdAt: true }
            })

            if (currentOrder) {
                const closedRegister = await prisma.cashRegister.findFirst({
                    where: {
                        status: 'CLOSED',
                        openedAt: { lte: currentOrder.createdAt },
                        closedAt: { gte: currentOrder.createdAt }
                    }
                })

                if (closedRegister) {
                    throw new Error('Cannot modify order from closed register.')
                }
            }

            const order = await prisma.order.update({
                where: { id: params.id },
                data: {
                    ...(data.status && { status: data.status }),
                    ...(data.total !== undefined && { total: data.total }),
                    ...(data.notes !== undefined && { notes: data.notes }),
                    ...(data.paymentMethod && { paymentMethod: data.paymentMethod }),
                    ...(data.pickupTime !== undefined && { pickupTime: data.pickupTime ? new Date(data.pickupTime) : null })
                },
                include: { items: { include: { product: true } }, table: true }
            })

            server?.publish('orders', JSON.stringify({ type: 'ORDER_UPDATED', order }))

            return order
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid order data' }
        }
    })

    // Add items to existing order
    .post('/:id/items', async ({ params, body, server, set }) => {
        try {
            const data = addOrderItemsSchema.parse(body)
            const items = data.items

            // Fetch products to verify prices
            const productIds = items.map((i: any) => i.productId)
            const products = await prisma.product.findMany({
                where: { id: { in: productIds } },
                include: { variations: true }
            })

            // Prepare verified items data
            let newItemsTotal = 0
            const verifiedItems = items.map((item: any) => {
                const product = products.find(p => p.id === item.productId)
                if (!product) throw new Error(`Product not found: ${item.productId}`)

                let price = product.price
                let variationPrice = undefined

                // Check variation if provided
                if (item.variationName) {
                    const variation = product.variations.find(v => v.name === item.variationName)
                    if (variation) {
                        price = variation.price
                        variationPrice = variation.price
                    }
                }

                newItemsTotal += price * item.quantity

                return {
                    orderId: params.id,
                    productId: item.productId,
                    quantity: item.quantity,
                    course: item.course || product.defaultCourse || 'ALTRO',
                    selectedModifiers: item.selectedModifiers || [],
                    variationName: item.variationName,
                    variationPrice: variationPrice,
                    notes: item.notes,
                    isSentToKitchen: true,
                    isReadyToServe: false
                }
            })

            // Create new items for order
            await prisma.orderItem.createMany({
                data: verifiedItems
            })

            // Update order total
            const order = await prisma.order.update({
                where: { id: params.id },
                data: {
                    total: { increment: newItemsTotal }
                },
                include: { items: { include: { product: true } }, table: true, payments: true }
            })

            // Notify kitchen of new items
            server?.publish('orders', JSON.stringify({ type: 'ORDER_ITEMS_ADDED', order }))

            // Trigger Kitchen Print
            triggerKitchenPrint(params.id)

            return order
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid order items data' }
        }
    })

    // Update order status
    .patch('/:id/status', async ({ params, body, server, set }) => {
        try {
            const statusSchema = z.object({
                status: z.enum(['PENDING', 'READY', 'COMPLETED', 'AWAITING_PAYMENT', 'REFUNDED'])
            })
            const { status } = statusSchema.parse(body)

            let lowStockAlerts: any[] = []

            const order = await prisma.$transaction(async (tx) => {
                const updatedOrder = await tx.order.update({
                    where: { id: params.id },
                    data: { status },
                    include: { items: { include: { product: true } }, table: true, payments: true }
                })

                // Auto-deduct ingredients when order is completed
                if (status === 'COMPLETED') {
                    try {
                        const alerts = await deductIngredientsForOrder(params.id, tx)
                        if (alerts) lowStockAlerts = alerts
                    } catch (err) {
                        console.error('Failed to deduct ingredients:', err)
                        throw err
                    }

                    // Auto-free table if it exists
                    if (updatedOrder.tableId) {
                        await tx.table.update({
                            where: { id: updatedOrder.tableId },
                            data: { status: 'LIBERO' } // Or 'PULIRE' if we had that flow
                        })
                        // We should notify about table update too, but we can't emit from inside tx easily
                        // unless we collect events. We'll do it after.
                    }
                }
                return updatedOrder
            })

            if (lowStockAlerts.length > 0) {
                // Notify about low stock
                server?.publish('notifications', JSON.stringify({
                    type: 'LOW_STOCK',
                    payload: {
                        title: '⚠️ Stock Basso',
                        message: `${lowStockAlerts.length} ingredienti sotto scorta minima`,
                        ingredients: lowStockAlerts.map((i: any) => i.name)
                    }
                }))
            }

            server?.publish('orders', JSON.stringify({ type: 'ORDER_UPDATED', order }))

            return order
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid order status data' }
        }
    })

    // Mark single item as ready (for kitchen)
    .patch('/:id/items/:itemId/ready', async ({ params, body, server }) => {
        const { ready } = body as { ready: boolean }

        // Update the item
        await prisma.orderItem.update({
            where: { id: params.itemId },
            data: {
                isReadyToServe: ready,
                readyAt: ready ? new Date() : null
            }
        })

        // Check if all sent items are ready
        const order = await prisma.order.findUnique({
            where: { id: params.id },
            include: { items: { where: { isSentToKitchen: true } } }
        })

        const allReady = order?.items.every(i => i.isReadyToServe)

        // Auto-update order status to READY if all items are ready
        if (allReady && order?.status === 'PENDING') {
            await prisma.order.update({
                where: { id: params.id },
                data: { status: 'READY' }
            })
        }

        // Fetch full order for response
        const fullOrder = await prisma.order.findUnique({
            where: { id: params.id },
            include: { items: { include: { product: true } }, table: true }
        })

        server?.publish('orders', JSON.stringify({
            type: 'ITEM_READY',
            order: fullOrder,
            itemId: params.itemId,
            allReady
        }))

        return fullOrder
    })

    // Mark all items as ready (atomic)
    .post('/:id/ready-all', async ({ params, server }) => {
        const { id } = params

        const order = await prisma.$transaction(async (tx) => {
            // Update all items that are sent to kitchen
            await tx.orderItem.updateMany({
                where: { orderId: id, isSentToKitchen: true },
                data: {
                    isReadyToServe: true,
                    readyAt: new Date()
                }
            })

            // Update order status to READY
            return tx.order.update({
                where: { id },
                data: { status: 'READY' },
                include: { items: { include: { product: true } }, table: true }
            })
        })

        server?.publish('orders', JSON.stringify({ type: 'ORDER_READY', order }))

        return order
    })

    // Delete item from order
    .delete('/:id/items/:itemId', async ({ params, server }) => {
        const { id, itemId } = params

        const orderCheck = await prisma.order.findUnique({
            where: { id },
            select: { createdAt: true, status: true }
        })

        if (!orderCheck) throw new Error('Order not found')
        if (orderCheck.status === 'COMPLETED') throw new Error('Cannot delete items from completed order')

        // Security Check: Closed Register
        const closedRegister = await prisma.cashRegister.findFirst({
            where: {
                status: 'CLOSED',
                openedAt: { lte: orderCheck.createdAt },
                closedAt: { gte: orderCheck.createdAt }
            }
        })
        if (closedRegister) throw new Error('Register closed for this order.')

        // Get item details to subtract price
        const item = await prisma.orderItem.findUnique({
            where: { id: itemId },
            include: { product: true }
        })

        if (!item) throw new Error('Item not found')

        let price = item.variationPrice ?? item.product.price
        const deduction = price * item.quantity

        await prisma.$transaction(async (tx) => {
            // Delete the item
            await tx.orderItem.delete({ where: { id: itemId } })

            // Update order total
            await tx.order.update({
                where: { id },
                data: { total: { decrement: deduction } }
            })

            // Check if order is now empty
            const remainingItems = await tx.orderItem.count({ where: { orderId: id } })
            if (remainingItems === 0) {
                // Determine logic: Cancel the order or just leave it empty?
                // User requirement: "elimin l'unico prodotto... auto-save"
                // Ideally, if it's the last item, we can delete the order OR mark it CANCELLED
                // Let's mark it PENDING but verify Table Status. 
                // Wait, if it's empty, we should probably just delete the order or close the table.
                // Let's CANCEL the order so it stays in history as cancelled, or DELETE it?
                // Deleting is cleaner for "I made a mistake starting this table".

                const tableOrder = await tx.order.findUnique({ where: { id }, select: { tableId: true } })

                // Let's DELETE the empty order to clean up
                await tx.order.delete({ where: { id } })

                if (tableOrder?.tableId) {
                    await tx.table.update({
                        where: { id: tableOrder.tableId },
                        data: { status: 'LIBERO' }
                    })
                }
            }
        })

        // Fetch fresh order data (or null if deleted)
        const updatedOrder = await prisma.order.findUnique({
            where: { id },
            include: { items: { include: { product: true } }, table: true }
        })

        if (!updatedOrder) {
            // Order was deleted
            server?.publish('orders', JSON.stringify({ type: 'ORDER_DELETED', orderId: id }))
            return { success: true, orderDeleted: true }
        } else {
            server?.publish('orders', JSON.stringify({ type: 'ORDER_UPDATED', order: updatedOrder }))
            return updatedOrder
        }
    })

    // Send to kitchen
    .post('/:id/send-to-kitchen', async ({ params, server }) => {
        await prisma.orderItem.updateMany({
            where: { orderId: params.id, isSentToKitchen: false },
            data: { isSentToKitchen: true }
        })

        const order = await prisma.order.findUnique({
            where: { id: params.id },
            include: { items: { include: { product: true } }, table: true }
        })

        server?.publish('orders', JSON.stringify({ type: 'KITCHEN_ORDER', order }))

        // Trigger Kitchen Print
        triggerKitchenPrint(params.id)

        return order
    })

    // Print preconto (pre-bill) without closing order
    .post('/:id/preconto', async ({ params }) => {
        // Update order status to AWAITING_PAYMENT
        const order = await prisma.order.update({
            where: { id: params.id },
            data: { status: 'AWAITING_PAYMENT' as any },
            include: {
                items: { include: { product: true } },
                table: true
            }
        })

        // Print Preconto
        const settings = await prisma.settings.findUnique({ where: { id: 'default' } }) as any || {}
        const precontoSettings = { ...settings, headerText: "PRECONTO - NON FISCALE" }
        const content = generateReceipt(order, precontoSettings)

        if (settings?.printerIp && settings?.printerName) {
            try {
                await sendToPrinter(settings.printerName, settings.printerIp, content)
            } catch (e) {
                console.error("Preconto print failed", e)
            }
        }

        return { success: true, order }
    })

    // Confirm payment received for preconto
    .patch('/:id/confirm-payment', async ({ params, body }: any) => {
        const { id } = params
        const { paymentMethod } = body as { paymentMethod: 'CASH' | 'CARD' }

        // Update order to COMPLETED and set payment method
        const order = await prisma.order.update({
            where: { id },
            data: {
                status: 'COMPLETED',
                paymentMethod: paymentMethod
            },
            include: {
                items: { include: { product: true } },
                table: true
            }
        })

        // Free up the table if it's a table order
        if (order.tableId) {
            await prisma.table.update({
                where: { id: order.tableId },
                data: { status: 'LIBERO' }
            })
        }

        return { success: true, order }
    })
