import { z } from 'zod'

// Item structure for orders
const orderItemSchema = z.object({
    productId: z.string().uuid('Invalid product ID'),
    quantity: z.number().int().positive('Quantity must be positive'),
    variationName: z.string().max(100).optional(),
    selectedModifiers: z.array(z.string()).default([]),
    course: z.enum(['ANTIPASTI', 'PRIMI', 'SECONDI', 'CONTORNI', 'DESSERT', 'BEVANDE', 'ALTRO']).optional(),
    notes: z.string().max(500).optional()
})

export const createOrderSchema = z.object({
    tableId: z.string().uuid('Invalid table ID').optional().nullable(),
    tableNumber: z.number().int().positive('Table number must be positive').optional(),
    customerName: z.string().max(100).optional(),
    isTakeaway: z.boolean().default(false),
    pickupTime: z.string().datetime().optional().nullable(),
    guests: z.number().int().min(1, 'Must have at least 1 guest').optional(),
    notes: z.string().max(500).optional(),
    status: z.enum(['PENDING', 'READY', 'COMPLETED', 'AWAITING_PAYMENT', 'REFUNDED']).default('PENDING'),
    paymentMethod: z.enum(['CASH', 'CARD']).optional(),
    items: z.array(orderItemSchema).default([])
})

export const updateOrderSchema = z.object({
    status: z.enum(['PENDING', 'READY', 'COMPLETED', 'AWAITING_PAYMENT', 'REFUNDED']).optional(),
    total: z.number().min(0, 'Total cannot be negative').optional(),
    notes: z.string().max(500).optional(),
    paymentMethod: z.enum(['CASH', 'CARD']).optional(),
    pickupTime: z.string().datetime().optional().nullable()
})

export const addOrderItemsSchema = z.object({
    items: z.array(orderItemSchema).min(1, 'At least one item is required')
})

export type OrderItemInput = z.infer<typeof orderItemSchema>
export type CreateOrderInput = z.infer<typeof createOrderSchema>
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>
export type AddOrderItemsInput = z.infer<typeof addOrderItemsSchema>
