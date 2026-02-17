import { Elysia } from 'elysia'
import { lucia } from '../lib/lucia'

/**
 * Auth plugin - Derives user and session from cookies
 * Use this as base for other middleware
 */
export const authPlugin = new Elysia({ name: 'auth-plugin' })
    .derive(async ({ cookie: { auth_session } }) => {
        const sessionId = auth_session?.value
        if (!sessionId || typeof sessionId !== 'string') {
            return { user: null, session: null }
        }

        const { session, user } = await lucia.validateSession(sessionId)
        if (session && session.fresh) {
            const sessionCookie = lucia.createSessionCookie(session.id)
            auth_session.set({
                value: sessionCookie.value,
                ...sessionCookie.attributes
            })
        }
        if (!session) {
            const sessionCookie = lucia.createBlankSessionCookie()
            auth_session.set({
                value: sessionCookie.value,
                ...sessionCookie.attributes
            })
        }
        return { user, session }
    })

/**
 * Middleware: Require authentication
 * Returns 401 if user is not authenticated
 */
export const requireAuth = (app: Elysia) =>
    app.use(authPlugin).guard({
        beforeHandle({ user, set }: any) {
            if (!user) {
                set.status = 401
                return { error: 'Unauthorized' }
            }
            return undefined
        }
    })

/**
 * Middleware: Require specific roles
 * Returns 401 if not authenticated, 403 if insufficient permissions
 */
export const requireRole = (roles: Array<'SUPER_ADMIN' | 'SHOP_MANAGER' | 'WAITER' | 'KITCHEN'>) => (app: Elysia) =>
    app.use(authPlugin).guard({
        beforeHandle({ user, set }: any) {
            if (!user) {
                set.status = 401
                return { error: 'Unauthorized' }
            }
            if (!roles.includes(user.role as 'SUPER_ADMIN' | 'SHOP_MANAGER' | 'WAITER' | 'KITCHEN')) {
                set.status = 403
                return { error: 'Forbidden: Insufficient permissions' }
            }
            return undefined
        }
    })

// Legacy exports for backward compatibility
export const isAuthenticated = requireAuth
export const hasRole = requireRole
