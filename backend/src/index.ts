import { Elysia } from 'elysia'
import { cors } from '@elysiajs/cors'
import { swagger } from '@elysiajs/swagger'
import { log } from './lib/logger'
import { lucia } from './lib/lucia'
import { prisma } from './lib/prisma'

// Routes
import { authRoutes } from './routes/auth'
import { productsRoutes } from './routes/products'
import { categoriesRoutes } from './routes/categories'
import { ordersRoutes } from './routes/orders'
import { tablesRoutes } from './routes/tables'
import { customersRoutes } from './routes/customers'
import { usersRoutes } from './routes/users'
import { settingsRoutes } from './routes/settings'
import { printAreasRoutes } from './routes/print-areas'
import { printRoutes } from './routes/print'
import { analyticsRoutes } from './routes/analytics'
import { cashRegisterRoutes } from './routes/cash-register'
import { couponsRoutes } from './routes/coupons'
import { ingredientsRoutes } from './routes/ingredients'

const PORT = process.env.PORT || 3020

// CORS Origin Whitelist
const getAllowedOrigins = (): string[] => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3020'
    return allowedOrigins.split(',').map(origin => origin.trim())
}

// WebSocket Channel Authorization by Role
const getChannelsForRole = (role: string): string[] => {
    const baseChannels = ['notifications']

    switch (role) {
        case 'SUPER_ADMIN':
            return [...baseChannels, 'orders', 'tables', 'kitchen']
        case 'SHOP_MANAGER':
            return [...baseChannels, 'orders', 'tables', 'kitchen']
        case 'WAITER':
            return [...baseChannels, 'orders', 'tables']
        case 'KITCHEN':
            return [...baseChannels, 'kitchen', 'orders']
        default:
            return baseChannels
    }
}

const app = new Elysia()
    .use(cors({
        origin: getAllowedOrigins(),
        credentials: true,
        allowedHeaders: ['Content-Type', 'Authorization'],
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
    }))
    .use(swagger({
        documentation: {
            info: {
                title: 'JetGest2 API',
                version: '1.0.0'
            }
        }
    }))
    .get('/', () => ({ status: 'ok', name: 'JetGest2 API', version: '1.0.0' }))
    .use(authRoutes)
    .use(productsRoutes)
    .use(categoriesRoutes)
    .use(ordersRoutes)
    .use(tablesRoutes)
    .use(customersRoutes)
    .use(usersRoutes)
    .use(settingsRoutes)
    .use(printAreasRoutes)
    .use(printRoutes)
    .use(analyticsRoutes)
    .use(cashRegisterRoutes)
    .use(couponsRoutes)
    .use(ingredientsRoutes)
    .ws('/ws', {
        async open(ws) {
            try {
                // In Elysia, cookies are available directly on the context
                const context = ws.data as any
                log.debug('WebSocket context keys:', Object.keys(context))
                log.debug('Cookie object:', context.cookie)

                const cookies = context.cookie || {}

                // Try to get session ID from URL query parameter first
                let sessionId: string | null = null
                try {
                    const urlParams = new URLSearchParams(ws.url?.split('?')[1] || '')
                    sessionId = urlParams.get('token')
                    if (sessionId) {
                        log.debug('Session ID from URL token:', sessionId)
                    }
                } catch (e) {
                    log.debug('Failed to parse URL parameters:', e)
                }

                // Fallback to cookie if no token in URL
                if (!sessionId) {
                    sessionId = cookies.auth_session?.value
                    if (sessionId) {
                        log.debug('Session ID from cookie:', sessionId)
                    }
                }

                if (!sessionId || typeof sessionId !== 'string') {
                    log.warn('WebSocket connection attempt without valid session - rejecting')
                    ws.close(1008, 'Unauthorized')
                    return
                }

                // Validate session with lucia
                const { session, user } = await lucia.validateSession(sessionId)
                if (!session || !user) {
                    log.warn('WebSocket connection with invalid session - rejecting')
                    ws.close(1008, 'Unauthorized')
                    return
                }

                // Get user details from database
                const dbUser = await prisma.user.findUnique({
                    where: { id: user.id },
                    select: { id: true, name: true, role: true }
                })

                if (!dbUser) {
                    log.warn(`WebSocket connection for non-existent user ${user.id} - rejecting`)
                    ws.close(1008, 'Unauthorized')
                    return
                }

                // Store user info on connection
                (ws.data as any).user = dbUser

                // Subscribe to role-appropriate channels
                const allowedChannels = getChannelsForRole(dbUser.role)
                allowedChannels.forEach(channel => {
                    ws.subscribe(channel)
                })

                log.info(`✅ WebSocket authenticated: ${dbUser.name} (${dbUser.role}) subscribed to ${allowedChannels.join(', ')}`)
            } catch (error) {
                log.error('WebSocket open handler error:', error)
                ws.close(1011, 'Internal error')
            }
        },

        message(ws, message) {
            try {
                const data = typeof message === 'string' ? JSON.parse(message) : message
                const allowedChannels = getChannelsForRole((ws.data as any).user?.role || 'GUEST')

                if (data.type === 'SUBSCRIBE') {
                    // Validate channel subscription
                    if (!allowedChannels.includes(data.channel)) {
                        log.warn(`Unauthorized subscription attempt to ${data.channel} by ${(ws.data as any).user?.name}`)
                        return
                    }
                    ws.subscribe(data.channel)
                    log.debug(`${(ws.data as any).user?.name} subscribed to ${data.channel}`)
                }

                // Handle notification broadcasts from clients
                if (data.type === 'NOTIFY') {
                    const targetChannel = data.channel || 'notifications'
                    if (!allowedChannels.includes(targetChannel)) {
                        log.warn(`Unauthorized publish attempt to ${targetChannel} by ${(ws.data as any).user?.name}`)
                        return
                    }
                    ws.publish(targetChannel, JSON.stringify({
                        type: data.eventType,
                        payload: data.payload,
                        timestamp: new Date().toISOString(),
                        sentBy: (ws.data as any).user?.name
                    }))
                }
            } catch (error) {
                log.error('WebSocket message handler error:', error)
            }
        },

        close(ws) {
            log.info(`WebSocket disconnected: ${(ws.data as any).user?.name || 'unknown'} `)
        }
    })
    .listen({
        port: PORT,
        hostname: '0.0.0.0'
    })

log.info(`🚀 JetGest2 Backend running at http://localhost:${PORT}`)
log.info(`📚 Swagger docs at http://localhost:${PORT}/swagger`)

export { app }
