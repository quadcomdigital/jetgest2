import { z } from 'zod'

export const createIngredientSchema = z.object({
    name: z.string().min(1, 'Ingredient name is required').max(100, 'Name too long'),
    unit: z.string().min(1, 'Unit is required').max(10, 'Unit too long'),
    stock: z.number().min(0, 'Stock cannot be negative').default(0),
    minStock: z.number().min(0, 'Min stock cannot be negative').default(10),
    cost: z.number().min(0, 'Cost cannot be negative').default(0),
    isActive: z.boolean().default(true).optional()
})

export const updateIngredientSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    unit: z.string().min(1).max(10).optional(),
    stock: z.number().min(0).optional(),
    minStock: z.number().min(0).optional(),
    cost: z.number().min(0).optional(),
    isActive: z.boolean().optional()
})

export const stockAdjustmentSchema = z.object({
    quantity: z.number().optional(),
    newStock: z.number().min(0).optional(),
    reason: z.string().min(1, 'Reason is required').max(500),
    createdBy: z.string().optional()
})

export type CreateIngredientInput = z.infer<typeof createIngredientSchema>
export type UpdateIngredientInput = z.infer<typeof updateIngredientSchema>
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>
