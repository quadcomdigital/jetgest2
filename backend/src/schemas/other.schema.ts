import { z } from 'zod'

// Category schema
export const createCategorySchema = z.object({
    name: z.string().min(1, 'Category name is required').max(100, 'Name too long'),
    description: z.string().max(500, 'Description too long').optional(),
    color: z.string().optional(),
    icon: z.string().optional()
})

export const updateCategorySchema = z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    color: z.string().optional(),
    icon: z.string().optional()
})

// Settings schema
export const updateSettingsSchema = z.object({
    restaurantName: z.string().max(100).optional(),
    address: z.string().max(200).optional(),
    phone: z.string().max(20).optional(),
    email: z.string().email().optional(),
    vat: z.string().max(20).optional(),
    currency: z.string().max(3).optional(),
    timezone: z.string().optional(),
    language: z.string().max(10).optional(),
    primaryColor: z.string().optional(),
    appLogoUrl: z.string().url().optional(),
    logoUrl: z.string().url().optional(), // For backward compatibility
    headerText: z.string().max(500).optional(),
    footerText: z.string().max(500).optional(),
    enableKitchenPrint: z.boolean().optional(),
    enableReceiptPrint: z.boolean().optional(),
    printerIp: z.string().optional(),
    printerName: z.string().optional(),
    paperWidth: z.string().optional(),
    kitchenPrinterIp: z.string().optional(),
    kitchenPrinterName: z.string().optional(),
    autoPrintKitchen: z.boolean().optional(),
    customReceiptTemplate: z.string().optional(),
    receiptTemplate: z.string().optional(),
    taxRate: z.number().min(0).max(100).optional(),
    serviceCharge: z.number().min(0).optional()
})

// Cash Register schema
export const createCashRegisterSchema = z.object({
    amount: z.number().positive('Amount must be positive'),
    type: z.enum(['OPENING', 'CLOSING', 'DEPOSIT', 'WITHDRAWAL']),
    notes: z.string().max(500).optional()
})

// Analytics query schema
export const analyticsQuerySchema = z.object({
    period: z.enum(['today', 'week', 'month', 'year']).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    categoryId: z.string().uuid().optional()
})

export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>
export type CreateCashRegisterInput = z.infer<typeof createCashRegisterSchema>
export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>
