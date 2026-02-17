import { Elysia } from 'elysia'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { hashPin } from '../lib/pin'
import { z } from 'zod'

const createUserSchema = z.object({
    name: z.string().min(1),
    pin: z.string().length(4).regex(/^\d+$/, 'PIN must be 4 digits'),
    role: z.enum(['SUPER_ADMIN', 'SHOP_MANAGER', 'WAITER', 'KITCHEN']).optional(),
    avatar: z.string().optional()
})

const updateUserSchema = createUserSchema.partial()

export const usersRoutes = new Elysia({ prefix: '/api/users' })
    .use(requireRole(['SUPER_ADMIN']))
    .get('/', async () => {
        return prisma.user.findMany({
            select: {
                id: true,
                name: true,
                role: true,
                avatar: true,
                createdAt: true
            },
            orderBy: { name: 'asc' }
        })
    })

    // Create user
    .post('/', async ({ body, set }) => {
        try {
            const data = createUserSchema.parse(body)

            // Hash the PIN before storing
            const { hash: pinHash, salt: pinSalt } = await hashPin(data.pin)

            return prisma.user.create({
                data: {
                    name: data.name,
                    pinHash,
                    pinSalt,
                    role: data.role || 'WAITER',
                    avatar: data.avatar
                },
                select: { id: true, name: true, role: true, avatar: true }
            })
        } catch (e: any) {
            set.status = 400
            return { error: e.message }
        }
    })

    // Update user
    .patch('/:id', async ({ params, body, set }) => {
        try {
            const data = updateUserSchema.partial().parse(body)
            const updateData: any = {}

            if (data.name) updateData.name = data.name
            if (data.role) updateData.role = data.role
            if (data.avatar !== undefined) updateData.avatar = data.avatar

            // If PIN is being updated, hash it
            if (data.pin) {
                const { hash: pinHash, salt: pinSalt } = await hashPin(data.pin)
                updateData.pinHash = pinHash
                updateData.pinSalt = pinSalt
            }

            return prisma.user.update({
                where: { id: params.id },
                data: updateData,
                select: { id: true, name: true, role: true, avatar: true }
            })
        } catch (e: any) {
            set.status = 400
            return { error: e.message }
        }
    })

    // Delete user
    .delete('/:id', async ({ params, set }) => {
        try {
            await prisma.user.delete({ where: { id: params.id } })
            return { success: true }
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === 'P2003') {
                    set.status = 409
                    return { error: 'Cannot delete: user is referenced by other records' }
                }
                if (error.code === 'P2025') {
                    set.status = 404
                    return { error: 'User not found' }
                }
            }
            set.status = 500
            return { error: 'Failed to delete user' }
        }
    })
