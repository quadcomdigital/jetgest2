import { Elysia } from 'elysia'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { createCustomerSchema, updateCustomerSchema } from '../schemas/customer.schema'

export const customersRoutes = new Elysia({ prefix: '/api/customers' })
    .use(requireRole(['WAITER', 'SHOP_MANAGER', 'SUPER_ADMIN']))
    
    // Get all customers
    .get('/', async ({ query }) => {
        const { search } = query
        return prisma.customer.findMany({
            where: search ? {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search } },
                    { email: { contains: search, mode: 'insensitive' } }
                ]
            } : undefined,
            orderBy: { name: 'asc' }
        })
    })

    // Get single customer
    .get('/:id', async ({ params }) => {
        return prisma.customer.findUnique({ where: { id: params.id } })
    })

    // Create customer
    .post('/', async ({ body, set }) => {
        try {
            const data = createCustomerSchema.parse(body)
            return prisma.customer.create({
                data: {
                    name: data.name,
                    phone: data.phone,
                    email: data.email,
                    address: data.address,
                    notes: data.notes
                }
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid customer data' }
        }
    })

    // Update customer
    .patch('/:id', async ({ params, body, set }) => {
        try {
            const data = updateCustomerSchema.parse(body)
            return prisma.customer.update({
                where: { id: params.id },
                data: {
                    ...(data.name && { name: data.name }),
                    ...(data.phone !== undefined && { phone: data.phone }),
                    ...(data.email !== undefined && { email: data.email }),
                    ...(data.address !== undefined && { address: data.address }),
                    ...(data.notes !== undefined && { notes: data.notes })
                }
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid customer data' }
        }
    })

    // Delete customer
    .delete('/:id', async ({ params, set }) => {
        try {
            await prisma.customer.delete({ where: { id: params.id } })
            return { success: true }
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === 'P2003') {
                    set.status = 409
                    return { error: 'Cannot delete: customer is referenced by orders or other records' }
                }
                if (error.code === 'P2025') {
                    set.status = 404
                    return { error: 'Customer not found' }
                }
            }
            set.status = 500
            return { error: 'Failed to delete customer' }
        }
    })
