import { Elysia } from 'elysia'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { createProductSchema, updateProductSchema } from '../schemas/product.schema'

export const productsRoutes = new Elysia({ prefix: '/api/products' })
    // Get all products
    .get('/', async ({ query }) => {
        const { categoryId, available } = query
        return prisma.product.findMany({
            where: {
                isArchived: false,
                ...(categoryId && { categoryId }),
                ...(available !== undefined && { isAvailable: available === 'true' })
            },
            include: {
                category: true,
                variations: true
            },
            orderBy: { name: 'asc' }
        })
    })

    // Get single product
    .get('/:id', async ({ params }) => {
        return prisma.product.findUnique({
            where: { id: params.id },
            include: { category: true, variations: true, bom: true }
        })
    })

    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))
    
    // Create product
    .post('/', async ({ body, set }) => {
            try {
                const data = createProductSchema.parse(body)
                return prisma.product.create({
                    data: {
                        name: data.name,
                        price: data.price,
                        categoryId: data.categoryId,
                        defaultCourse: data.defaultCourse || 'ALTRO',
                        image: data.image,
                        isAvailable: true,
                        isArchived: false
                    },
                    include: { category: true, variations: true }
                })
            } catch (error) {
                set.status = 400
                return { error: error instanceof Error ? error.message : 'Invalid product data' }
            }
        })

        // Update product
        .patch('/:id', async ({ params, body, set }) => {
            try {
                const data = updateProductSchema.parse(body)
                return prisma.product.update({
                    where: { id: params.id },
                    data: {
                        ...(data.name && { name: data.name }),
                        ...(data.price !== undefined && { price: data.price }),
                        ...(data.categoryId && { categoryId: data.categoryId }),
                        ...(data.defaultCourse && { defaultCourse: data.defaultCourse }),
                        ...(data.image !== undefined && { image: data.image }),
                        ...(data.active !== undefined && { isAvailable: data.active })
                    },
                    include: { category: true, variations: true }
                })
            } catch (error) {
                set.status = 400
                return { error: error instanceof Error ? error.message : 'Invalid product data' }
            }
        })

        // Delete product (Soft Delete)
        .delete('/:id', async ({ params }) => {
            await prisma.product.update({
                where: { id: params.id },
                data: { isArchived: true, isAvailable: false }
            })
            return { success: true }
        })
