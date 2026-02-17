import { Elysia } from 'elysia'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { LowStockIngredient, StockAdjustment } from '../types'
import { Prisma } from '@prisma/client'
import { createIngredientSchema, updateIngredientSchema, stockAdjustmentSchema } from '../schemas/ingredient.schema'

export const ingredientsRoutes = new Elysia({ prefix: '/api/ingredients' })
    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER', 'KITCHEN']))
    // Get all ingredients with stock info
    .get('/', async () => {
        return prisma.ingredient.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' }
        })
    })

    // Get ingredients with low stock
    .get('/low-stock', async () => {
        const ingredients = await prisma.ingredient.findMany({
            where: { isActive: true }
        })
        return ingredients.filter(i => i.stock <= i.minStock)
    })

    // Get single ingredient with movements
    .get('/:id', async ({ params }) => {
        return prisma.ingredient.findUnique({
            where: { id: params.id },
            include: {
                movements: {
                    orderBy: { createdAt: 'desc' },
                    take: 20
                },
                bomItems: {
                    include: { product: true }
                }
            }
        })
    })

    // Create ingredient
    .post('/', async ({ body, set }) => {
        try {
            const data = createIngredientSchema.parse(body)
            return prisma.ingredient.create({
                data: {
                    name: data.name,
                    unit: data.unit,
                    stock: data.stock,
                    minStock: data.minStock,
                    cost: data.cost,
                    isActive: true
                }
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid ingredient data' }
        }
    })

    // Update ingredient
    .patch('/:id', async ({ params, body, set }) => {
        try {
            const data = updateIngredientSchema.parse(body)
            return prisma.ingredient.update({
                where: { id: params.id },
                data
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid ingredient data' }
        }
    })

    // Delete (soft delete)
    .delete('/:id', async ({ params }) => {
        return prisma.ingredient.update({
            where: { id: params.id },
            data: { isActive: false }
        })
    })

    // Load stock (carico)
    .post('/:id/load', async ({ params, body }) => {
        const { quantity = 0, reason, createdBy } = body as StockAdjustment

        await prisma.$transaction([
            prisma.ingredient.update({
                where: { id: params.id },
                data: { stock: { increment: quantity } }
            }),
            prisma.stockMovement.create({
                data: {
                    ingredientId: params.id,
                    quantity,
                    type: 'LOAD',
                    reason,
                    createdBy
                }
            })
        ])

        return prisma.ingredient.findUnique({ where: { id: params.id } })
    })

    // Unload stock (scarico manuale)
    .post('/:id/unload', async ({ params, body, set }) => {
        try {
            const { quantity, reason, createdBy } = stockAdjustmentSchema.parse(body)
            const quantity_val = quantity ?? 0

            // Check if ingredient exists and has sufficient stock
            const ingredient = await prisma.ingredient.findUnique({ where: { id: params.id } })
            if (!ingredient) {
                set.status = 404
                return { error: 'Ingredient not found' }
            }

            if (ingredient.stock < quantity_val) {
                set.status = 400
                return { error: `Insufficient stock. Available: ${ingredient.stock}, Requested: ${quantity_val}` }
            }

            await prisma.$transaction([
                prisma.ingredient.update({
                    where: { id: params.id },
                    data: { stock: { decrement: quantity_val } }
                }),
                prisma.stockMovement.create({
                    data: {
                        ingredientId: params.id,
                        quantity: -quantity_val,
                        type: 'UNLOAD',
                        reason,
                        createdBy
                    }
                })
            ])

            return prisma.ingredient.findUnique({ where: { id: params.id } })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid unload data' }
        }
    })

    // Adjust stock (rettifica)
    .post('/:id/adjust', async ({ params, body, set }) => {
        try {
            const parsed = stockAdjustmentSchema.parse(body)
            const newStock = parsed.newStock ?? 0
            const reason = parsed.reason
            const createdBy = parsed.createdBy

            const current = await prisma.ingredient.findUnique({ where: { id: params.id } })
            if (!current) {
                set.status = 404
                return { error: 'Ingredient not found' }
            }

            if (newStock < 0) {
                set.status = 400
                return { error: 'Stock cannot be negative' }
            }

            const diff = newStock - current.stock

            await prisma.$transaction([
                prisma.ingredient.update({
                    where: { id: params.id },
                    data: { stock: newStock }
                }),
                prisma.stockMovement.create({
                    data: {
                        ingredientId: params.id,
                        quantity: diff,
                        type: 'ADJUSTMENT',
                        reason: reason || `Rettifica da ${current.stock} a ${newStock}`,
                        createdBy
                    }
                })
            ])

            return prisma.ingredient.findUnique({ where: { id: params.id } })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid adjustment data' }
        }
    })

// === AUTO-DEDUCT FUNCTION (called when order is completed) ===
export async function deductIngredientsForOrder(
    orderId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma
) {
    const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
            items: {
                include: {
                    product: {
                        include: {
                            bom: {
                                include: { ingredient: true }
                            }
                        }
                    }
                }
            }
        }
    })

    if (!order) return
    if (order.isDeducted) {
        // Order already deducted, skipping
        return
    }

    const deductions: { ingredientId: string; quantity: number }[] = []

    for (const item of order.items) {
        if (!item.product.bom) continue

        for (const bomItem of item.product.bom) {
            const totalQty = bomItem.quantity * item.quantity
            deductions.push({
                ingredientId: bomItem.ingredientId,
                quantity: totalQty
            })
        }
    }

    // Aggregate deductions by ingredient
    const aggregated: Record<string, number> = {}
    for (const d of deductions) {
        aggregated[d.ingredientId] = (aggregated[d.ingredientId] || 0) + d.quantity
    }

    // Execute deductions using the passed transaction
    // Note: If tx is provided, we should NOT use $transaction inside, but just await the promises?
    // Or if tx IS the transaction client, we just use it.
    // However, the original code used $transaction(operations).
    // If we are already in a transaction, we should just execute the operations sequentially or Promise.all using tx.

    // Better strategy: Return the operations/promises, or execute them.
    // If tx is passed, we assume we are inside a transaction.

    const operations: any[] = []

    for (const [ingredientId, quantity] of Object.entries(aggregated)) {
        operations.push(
            tx.ingredient.update({
                where: { id: ingredientId },
                data: { stock: { decrement: quantity } }
            }),
            tx.stockMovement.create({
                data: {
                    ingredientId,
                    quantity: -quantity,
                    type: 'ORDER',
                    reason: `Ordine #${order.id.slice(-6)}`
                }
            })
        )
    }

    if (operations.length > 0) {
        // If we are using the default prisma client, we use $transaction. 
        // If we are using a transaction client (tx), we cannot use $transaction on it (nested).
        // We should just await Promise.all(operations).
        // BUT operations are Promises? No, they are Prisma Promises.

        if (tx === prisma) {
            await prisma.$transaction(operations)
        } else {
            // We are already in a transaction, just await them
            for (const op of operations) {
                await op
            }
        }

        // Mark as deducted
        await tx.order.update({
            where: { id: orderId },
            data: { isDeducted: true }
        })
    }

    // Check for low stock alerts (using tx)
    const lowStockIngredients = await tx.ingredient.findMany({
        where: {
            id: { in: Object.keys(aggregated) },
            isActive: true
        }
    })

    return lowStockIngredients.filter((i: LowStockIngredient) => i.stock <= i.minStock)
}
