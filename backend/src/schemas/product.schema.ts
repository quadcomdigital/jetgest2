import { z } from 'zod'

export const createProductSchema = z.object({
    name: z.string().min(1, 'Product name is required').max(100, 'Name too long'),
    price: z.number().positive('Price must be positive'),
    description: z.string().max(500, 'Description too long').optional(),
    categoryId: z.string().uuid('Invalid category ID'),
    image: z.string().url('Invalid image URL').optional(),
    active: z.boolean().default(true).optional(),
    printAreaId: z.string().uuid('Invalid print area ID').optional(),
    defaultCourse: z.enum(['ANTIPASTI', 'PRIMI', 'SECONDI', 'CONTORNI', 'DESSERT', 'BEVANDE', 'ALTRO']).optional()
})

export const updateProductSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    price: z.number().positive().optional(),
    description: z.string().max(500).optional(),
    categoryId: z.string().uuid().optional(),
    image: z.string().url().optional(),
    active: z.boolean().optional(),
    printAreaId: z.string().uuid().optional(),
    defaultCourse: z.enum(['ANTIPASTI', 'PRIMI', 'SECONDI', 'CONTORNI', 'DESSERT', 'BEVANDE', 'ALTRO']).optional()
})

export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
