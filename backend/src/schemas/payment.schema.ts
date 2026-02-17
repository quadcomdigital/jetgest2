import { z } from 'zod'

export const createPaymentSchema = z.object({
    orderId: z.string().uuid('Invalid order ID'),
    amount: z.number().positive('Amount must be positive'),
    method: z.enum(['CASH', 'CARD', 'DIGITAL_WALLET'], { errorMap: () => ({ message: 'Invalid payment method' }) }),
    notes: z.string().max(500, 'Notes too long').optional(),
    reference: z.string().max(100, 'Reference too long').optional()
})

export const updatePaymentSchema = z.object({
    amount: z.number().positive().optional(),
    method: z.enum(['CASH', 'CARD', 'DIGITAL_WALLET']).optional(),
    notes: z.string().max(500).optional(),
    status: z.enum(['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED']).optional()
})

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>
