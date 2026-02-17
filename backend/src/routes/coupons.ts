import { Elysia } from 'elysia'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { createCouponSchema, updateCouponSchema, validateCouponSchema } from '../schemas/coupon.schema'
export const couponsRoutes = new Elysia({ prefix: '/api/coupons' })
    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))
    // Get all coupons
    .get('/', async () => {
        return prisma.coupon.findMany({
            orderBy: { createdAt: 'desc' }
        })
    })

    // Get active coupons only
    .get('/active', async () => {
        const now = new Date()
        return prisma.coupon.findMany({
            where: {
                isActive: true,
                validFrom: { lte: now },
                OR: [
                    { validUntil: null },
                    { validUntil: { gte: now } }
                ]
            },
            orderBy: { createdAt: 'desc' }
        })
    })

    // Validate a coupon code (deprecated - use /apply for atomic validation + usage)
    .post('/validate', async ({ body, set }) => {
        try {
            const { code, orderTotal } = validateCouponSchema.parse(body)

            const coupon = await prisma.coupon.findUnique({
                where: { code: code.toUpperCase() }
            })

            if (!coupon) {
                return { valid: false, error: 'Coupon not found' }
            }

            if (!coupon.isActive) {
                return { valid: false, error: 'Coupon not active' }
            }

            const now = new Date()
            if (coupon.validFrom > now) {
                return { valid: false, error: 'Coupon not yet valid' }
            }

            if (coupon.validUntil && coupon.validUntil < now) {
                return { valid: false, error: 'Coupon expired' }
            }

            if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
                return { valid: false, error: 'Coupon exhausted' }
            }

            if (orderTotal < coupon.minOrder) {
                return { valid: false, error: `Minimum order €${coupon.minOrder.toFixed(2)}` }
            }

            // Calculate discount
            let discountAmount = 0
            if (coupon.discountType === 'PERCENTAGE') {
                discountAmount = orderTotal * (coupon.discountValue / 100)
            } else {
                discountAmount = Math.min(coupon.discountValue, orderTotal)
            }

            return {
                valid: true,
                coupon: {
                    id: coupon.id,
                    code: coupon.code,
                    description: coupon.description,
                    discountType: coupon.discountType,
                    discountValue: coupon.discountValue
                },
                discountAmount
            }
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid coupon validation data' }
        }
    })

    // Apply coupon (atomic validation + usage increment)
    .post('/apply', async ({ body, set }) => {
        try {
            const { code, orderTotal } = validateCouponSchema.parse(body)

            // Use transaction to atomically validate and increment
            const result = await prisma.$transaction(async (tx) => {
                const coupon = await tx.coupon.findUnique({
                    where: { code: code.toUpperCase() }
                })

                if (!coupon) {
                    throw new Error('Coupon not found')
                }

                if (!coupon.isActive) {
                    throw new Error('Coupon not active')
                }

                const now = new Date()
                if (coupon.validFrom > now) {
                    throw new Error('Coupon not yet valid')
                }

                if (coupon.validUntil && coupon.validUntil < now) {
                    throw new Error('Coupon expired')
                }

                if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
                    throw new Error('Coupon exhausted')
                }

                if (orderTotal < coupon.minOrder) {
                    throw new Error(`Minimum order €${coupon.minOrder.toFixed(2)}`)
                }

                // Calculate discount
                let discountAmount = 0
                if (coupon.discountType === 'PERCENTAGE') {
                    discountAmount = orderTotal * (coupon.discountValue / 100)
                } else {
                    discountAmount = Math.min(coupon.discountValue, orderTotal)
                }

                // Atomically increment usage count
                const updated = await tx.coupon.update({
                    where: { id: coupon.id },
                    data: { usedCount: { increment: 1 } }
                })

                return {
                    valid: true,
                    coupon: {
                        id: updated.id,
                        code: updated.code,
                        description: updated.description,
                        discountType: updated.discountType,
                        discountValue: updated.discountValue
                    },
                    discountAmount
                }
            })

            return result
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid coupon data' }
        }
    })

    // Create new coupon
    .post('/', async ({ body, set }) => {
        try {
            const data = createCouponSchema.parse(body)

            return prisma.coupon.create({
                data: {
                    code: data.code.toUpperCase(),
                    description: data.description,
                    discountType: data.discountType,
                    discountValue: data.discountValue,
                    minOrder: data.minOrder || 0,
                    maxUses: data.maxUses || null,
                    validFrom: data.validFrom ? new Date(data.validFrom) : new Date(),
                    validUntil: data.validUntil ? new Date(data.validUntil) : null,
                    isActive: data.active ?? true
                }
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid coupon data' }
        }
    })

    // Update coupon
    .patch('/:id', async ({ params, body, set }) => {
        try {
            const data = updateCouponSchema.parse(body)

            return prisma.coupon.update({
                where: { id: params.id },
                data: {
                    ...(data.code && { code: data.code.toUpperCase() }),
                    ...(data.description !== undefined && { description: data.description }),
                    ...(data.discountType && { discountType: data.discountType }),
                    ...(data.discountValue !== undefined && { discountValue: data.discountValue }),
                    ...(data.minOrder !== undefined && { minOrder: data.minOrder }),
                    ...(data.maxUses !== undefined && { maxUses: data.maxUses }),
                    ...(data.validFrom && { validFrom: new Date(data.validFrom) }),
                    ...(data.validUntil !== undefined && { validUntil: data.validUntil ? new Date(data.validUntil) : null }),
                    ...(data.active !== undefined && { isActive: data.active })
                }
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid coupon data' }
        }
    })

    // Delete coupon
    .delete('/:id', async ({ params, set }) => {
        try {
            return prisma.coupon.delete({
                where: { id: params.id }
            })
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === 'P2025') {
                    set.status = 404
                    return { error: 'Coupon not found' }
                }
            }
            set.status = 500
            return { error: 'Failed to delete coupon' }
        }
    })

    // Increment usage count (called when coupon is applied to order)
    .post('/:id/use', async ({ params }) => {
        return prisma.coupon.update({
            where: { id: params.id },
            data: {
                usedCount: { increment: 1 }
            }
        })
    })
