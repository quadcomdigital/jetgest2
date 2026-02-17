import { z } from 'zod'

export const createTableSchema = z.object({
    number: z.number().int().positive(),
    capacity: z.number().int().positive(),
    floor: z.string().optional(),
    x: z.number().optional(),
    y: z.number().optional()
})

export const updateTableSchema = z.object({
    number: z.number().int().positive().optional(),
    capacity: z.number().int().positive().optional(),
    floor: z.string().optional(),
    status: z.enum(['LIBERO', 'OCCUPATO', 'CONTO', 'PULIRE']).optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    updatedAt: z.number().optional() // Client timestamp for conflict resolution
})

export type CreateTableInput = z.infer<typeof createTableSchema>
export type UpdateTableInput = z.infer<typeof updateTableSchema>
