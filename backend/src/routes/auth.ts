import { Elysia } from 'elysia'
import { lucia } from '../lib/lucia'
import { prisma } from '../lib/prisma'
import { verifyPin } from '../lib/pin'
import { z } from 'zod'

const loginSchema = z.object({
    pin: z.string().length(4)
})

export const authRoutes = new Elysia({ prefix: '/api/auth' })
    // Get available users (without PIN)
    .get('/users', async () => {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                role: true,
                avatar: true
            }
        })
        return users
    })

    // Login with PIN
    .post('/login', async ({ body, cookie, set }) => {
        try {
            const { pin } = loginSchema.parse(body)

            // Get all users with pinHash to verify against
            const users = await prisma.user.findMany({
                where: { pinHash: { not: null } },
                select: {
                    id: true,
                    name: true,
                    role: true,
                    avatar: true,
                    pinHash: true
                }
            })

            // Find matching user by verifying PIN against each hash
            let matchedUser = null
            for (const u of users) {
                if (u.pinHash && await verifyPin(pin, u.pinHash)) {
                    matchedUser = u
                    break
                }
            }

            if (!matchedUser) {
                set.status = 401
                return { error: 'PIN non valido' }
            }

            const session = await lucia.createSession(matchedUser.id, {})
            const sessionCookie = lucia.createSessionCookie(session.id)

            cookie[sessionCookie.name].set({
                value: sessionCookie.value,
                ...sessionCookie.attributes
            })

            return {
                user: {
                    id: matchedUser.id,
                    name: matchedUser.name,
                    role: matchedUser.role,
                    avatar: matchedUser.avatar
                }
            }
        } catch (e: any) {
            set.status = 400
            return { error: e.message }
        }
    })

    // Logout
    .post('/logout', async ({ cookie }) => {
        const sessionId = cookie.auth_session?.value
        if (sessionId && typeof sessionId === 'string') {
            await lucia.invalidateSession(sessionId)
            cookie.auth_session.remove()
        }
        return { success: true }
    })

    // Check session
    .get('/session', async ({ cookie }) => {
        const sessionId = cookie.auth_session?.value
        if (!sessionId || typeof sessionId !== 'string') return { user: null }

        const { session, user } = await lucia.validateSession(sessionId)
        if (!session || !user) return { user: null }

        const dbUser = await prisma.user.findUnique({
            where: { id: user.id },
            select: { id: true, name: true, role: true, avatar: true }
        })

        return { user: dbUser }
    })
