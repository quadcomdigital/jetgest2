import { Elysia } from 'elysia'
import { z, ZodSchema } from 'zod'

/**
 * Middleware factory: Validate request body with Zod schema
 * Returns 400 if validation fails with detailed error messages
 */
export const validateBody = <T extends ZodSchema>(schema: T) => (app: Elysia) =>
    app.guard({
        beforeHandle({ body, set }: any) {
            try {
                schema.parse(body)
            } catch (error) {
                if (error instanceof z.ZodError) {
                    set.status = 400
                    return {
                        error: 'Validation failed',
                        details: error.errors.map(e => ({
                            field: e.path.join('.'),
                            message: e.message
                        }))
                    }
                }
                set.status = 400
                return { error: 'Invalid request body' }
            }
            return undefined
        }
    })

/**
 * Middleware factory: Validate query parameters with Zod schema
 */
export const validateQuery = <T extends ZodSchema>(schema: T) => (app: Elysia) =>
    app.guard({
        beforeHandle({ query, set }: any) {
            try {
                schema.parse(query)
            } catch (error) {
                if (error instanceof z.ZodError) {
                    set.status = 400
                    return {
                        error: 'Invalid query parameters',
                        details: error.errors.map(e => ({
                            field: e.path.join('.'),
                            message: e.message
                        }))
                    }
                }
                set.status = 400
                return { error: 'Invalid query parameters' }
            }
            return undefined
        }
    })
