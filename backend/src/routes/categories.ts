import { Elysia } from 'elysia'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import { requireRole } from '../middleware/auth'
import { createCategorySchema, updateCategorySchema } from '../schemas/other.schema'

export const categoriesRoutes = new Elysia({ prefix: '/api/categories' })
    // Get all categories
    .get('/', async () => {
        return prisma.category.findMany({
            orderBy: { name: 'asc' }
        })
    })

    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))

    // Create category
    .post('/', async ({ body, set }) => {
        try {
            const data = createCategorySchema.parse(body)
            return prisma.category.create({ data: { name: data.name } })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid category data' }
        }
    })

    // Update category
    .patch('/:id', async ({ params, body, set }) => {
        try {
            const data = updateCategorySchema.parse(body)
            return prisma.category.update({
                where: { id: params.id },
                data: {
                    ...(data.name && { name: data.name })
                }
            })
        } catch (error) {
            set.status = 400
            return { error: error instanceof Error ? error.message : 'Invalid category data' }
        }
    })

    // Delete category
    .delete('/:id', async ({ params, set }) => {
        try {
            await prisma.category.delete({ where: { id: params.id } })
            return { success: true }
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === 'P2003') {
                    set.status = 409
                    return { error: 'Cannot delete: category has products assigned' }
                }
                if (error.code === 'P2025') {
                    set.status = 404
                    return { error: 'Category not found' }
                }
            }
            set.status = 500
            return { error: 'Failed to delete category' }
        }
    })
