import { Elysia } from 'elysia'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { updateSettingsSchema } from '../schemas/other.schema'

export const settingsRoutes = new Elysia({ prefix: '/api/settings' })
    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))
    .get('/', async () => {
        let settings = await prisma.settings.findUnique({ where: { id: 'default' } })
        if (!settings) {
            settings = await prisma.settings.create({
                data: { id: 'default' }
            })
        }
        return settings
    })

    // Update settings
    .patch('/', async ({ body, set }) => {
        try {
            const data = updateSettingsSchema.parse(body)
            return prisma.settings.upsert({
                where: { id: 'default' },
                update: {
                    ...(data.printerName && { printerName: data.printerName }),
                    ...(data.printerIp && { printerIp: data.printerIp }),
                    ...(data.paperWidth && { paperWidth: data.paperWidth }),
                    ...(data.headerText !== undefined && { headerText: data.headerText }),
                    ...(data.footerText !== undefined && { footerText: data.footerText }),
                    ...(data.autoPrintKitchen !== undefined && { autoPrintKitchen: data.autoPrintKitchen }),
                    ...(data.customReceiptTemplate !== undefined && { customReceiptTemplate: data.customReceiptTemplate }),
                    ...(data.receiptTemplate !== undefined && { receiptTemplate: data.receiptTemplate }),
                    ...(data.appLogoUrl !== undefined && { appLogoUrl: data.appLogoUrl }),
                    ...(data.primaryColor !== undefined && { primaryColor: data.primaryColor })
                },
                create: {
                    id: 'default'
                }
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid settings data' }
        }
    })
