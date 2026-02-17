import { z } from 'zod'

export const createCouponSchema = z.object({
    code: z.string().min(1, 'Coupon code is required').max(50, 'Code too long').toUpperCase(),
    description: z.string().max(500, 'Description too long').optional(),
    discountType: z.enum(['PERCENTAGE', 'FIXED'], {
        errorMap: () => ({ message: 'Discount type must be PERCENTAGE or FIXED' })
    }),
    discountValue: z.number().positive('Discount value must be positive'),
    minOrder: z.number().min(0, 'Minimum order cannot be negative').default(0),
    maxUses: z.number().int().positive('Max uses must be positive').optional().nullable(),
    validFrom: z.string().datetime().optional(),
    validUntil: z.string().datetime().optional().nullable(),
    active: z.boolean().default(true).optional()
})

export const updateCouponSchema = z.object({
    code: z.string().min(1).max(50).toUpperCase().optional(),
    description: z.string().max(500).optional(),
    discountType: z.enum(['PERCENTAGE', 'FIXED']).optional(),
    discountValue: z.number().positive().optional(),
    minOrder: z.number().min(0).optional(),
    maxUses: z.number().int().positive().optional().nullable(),
    validFrom: z.string().datetime().optional(),
    validUntil: z.string().datetime().optional().nullable(),
    active: z.boolean().optional()
})

export const validateCouponSchema = z.object({
    code: z.string().min(1, 'Coupon code is required').max(50),
    orderTotal: z.number().positive('Order total must be positive')
})

export type CreateCouponInput = z.infer<typeof createCouponSchema>
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>
