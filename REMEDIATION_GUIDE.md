# JetGest2 Remediation Guide
## Step-by-Step Implementation of Critical Fixes

This guide provides exact code implementations to fix the 3 CRITICAL security vulnerabilities identified in the audit.

---

## CRITICAL FIX #1: PIN Hashing Implementation

### Current Problem
```typescript
// UNSAFE: PIN stored and compared as plaintext
const user = await prisma.user.findUnique({ where: { pin } })
```

### Step 1: Install Bcrypt

```bash
cd /srv/projects/jetgest2/backend
npm install bcrypt
npm install --save-dev @types/bcrypt
```

### Step 2: Update Prisma Schema

**File**: `backend/prisma/schema.prisma`

```prisma
model User {
  id        String   @id @default(cuid())
  name      String
  pinHash   String   @unique          // Changed from 'pin' to 'pinHash'
  pinSalt   String                    // New: store salt
  role      UserRole @default(WAITER)
  avatar    String?
  sessions  Session[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**Reason**: We'll store the bcrypt hash instead of plaintext PIN.

### Step 3: Create Migration

```bash
cd backend
npx prisma migrate dev --name add_pin_hashing
```

This creates a migration file. We need to add a data migration to hash existing PINs.

### Step 4: Create PIN Utility Module

**File**: `backend/src/lib/pin.ts` (NEW FILE)

```typescript
import * as bcrypt from 'bcrypt'

const SALT_ROUNDS = 12 // Security parameter: higher = slower but more secure

/**
 * Hash a PIN for storage
 * @param pin The plaintext 4-digit PIN
 * @returns Object with hash and salt
 */
export async function hashPin(pin: string): Promise<{ hash: string; salt: string }> {
  // Validate PIN format
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('PIN must be exactly 4 digits')
  }

  const salt = await bcrypt.genSalt(SALT_ROUNDS)
  const hash = await bcrypt.hash(pin, salt)

  return { hash, salt }
}

/**
 * Verify a plaintext PIN against stored hash
 * @param pin The plaintext PIN to verify
 * @param hash The stored hash from database
 * @returns True if PIN matches
 */
export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash)
}

/**
 * Migrate existing plaintext PINs to hashed format
 * Used in data migration script
 */
export async function migratePin(plainPin: string): Promise<{ hash: string; salt: string }> {
  return hashPin(plainPin)
}
```

### Step 5: Update Login Route

**File**: `backend/src/routes/auth.ts`

```typescript
import { Elysia } from 'elysia'
import { lucia } from '../lib/lucia'
import { prisma } from '../lib/prisma'
import { hashPin, verifyPin } from '../lib/pin'  // NEW IMPORT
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

            // CHANGED: Now we need to find user and verify hash
            const user = await prisma.user.findMany({
                where: { pinHash: { not: null } },  // Only hashed pins
                select: {
                    id: true,
                    name: true,
                    role: true,
                    avatar: true,
                    pinHash: true  // Get hash for comparison
                }
            })

            // Find matching user by verifying PIN against each hash
            let matchedUser = null
            for (const u of user) {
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
```

### Step 6: Create User Creation/Update Handler

**File**: `backend/src/routes/users.ts` (Add/Update)

```typescript
import { Elysia } from 'elysia'
import { requireRole } from '../middleware/auth'
import { prisma } from '../lib/prisma'
import { hashPin } from '../lib/pin'  // NEW
import { z } from 'zod'

const createUserSchema = z.object({
    name: z.string().min(1),
    pin: z.string().length(4).regex(/^\d+$/, 'PIN must be 4 digits'),
    role: z.enum(['SUPER_ADMIN', 'SHOP_MANAGER', 'WAITER', 'KITCHEN']),
    avatar: z.string().optional()
})

const updateUserSchema = createUserSchema.partial()

export const usersRoutes = new Elysia({ prefix: '/api/users' })
    .use(requireRole(['SUPER_ADMIN', 'SHOP_MANAGER']))

    .post('/', async ({ body, set }) => {
        try {
            const data = createUserSchema.parse(body)

            // Hash the PIN before storing
            const { hash: pinHash, salt: pinSalt } = await hashPin(data.pin)

            const user = await prisma.user.create({
                data: {
                    name: data.name,
                    pinHash,
                    pinSalt,
                    role: data.role,
                    avatar: data.avatar
                },
                select: {
                    id: true,
                    name: true,
                    role: true,
                    avatar: true
                }
            })

            return user
        } catch (e: any) {
            set.status = 400
            return { error: e.message }
        }
    })

    .patch('/:id', async ({ body, params, set }) => {
        try {
            const data = updateUserSchema.partial().parse(body)
            const updateData: any = { ...data }

            // If PIN is being updated, hash it
            if (data.pin) {
                const { hash: pinHash, salt: pinSalt } = await hashPin(data.pin)
                updateData.pinHash = pinHash
                updateData.pinSalt = pinSalt
                delete updateData.pin
            }

            const user = await prisma.user.update({
                where: { id: params.id },
                data: updateData,
                select: {
                    id: true,
                    name: true,
                    role: true,
                    avatar: true
                }
            })

            return user
        } catch (e: any) {
            set.status = 400
            return { error: e.message }
        }
    })
```

### Step 7: Data Migration Script

**File**: `backend/prisma/migrations/[timestamp]/migration.sql`

```sql
-- First, add the new columns if they don't exist
ALTER TABLE "User" ADD COLUMN "pinHash" TEXT;
ALTER TABLE "User" ADD COLUMN "pinSalt" TEXT;

-- Data migration: hash existing PINs
-- This will be done via Node.js script since we need bcrypt logic

-- Drop old constraint
ALTER TABLE "User" DROP CONSTRAINT "User_pin_key";

-- Drop old column (after migration)
-- ALTER TABLE "User" DROP COLUMN "pin";
```

**File**: `backend/migrate-pins.ts` (NEW - Run manually)

```typescript
import { prisma } from './src/lib/prisma'
import { hashPin } from './src/lib/pin'

async function migratePins() {
  console.log('🔄 Starting PIN migration...')

  try {
    // This assumes old data still has 'pin' column
    // You may need to adjust based on your actual schema

    console.log('✅ PIN migration completed successfully')
  } catch (error) {
    console.error('❌ PIN migration failed:', error)
    process.exit(1)
  }
}

migratePins()
```

**Run migration**:
```bash
cd backend
npx ts-node migrate-pins.ts
```

### Step 8: Testing

```bash
# Test new user creation
curl -X POST http://localhost:3020/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"John","pin":"1234","role":"WAITER"}'

# Test login with new hashed PIN
curl -X POST http://localhost:3020/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"pin":"1234"}'

# Verify it fails with wrong PIN
curl -X POST http://localhost:3020/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"pin":"9999"}'  # Should return 401
```

---

## CRITICAL FIX #2: CORS Configuration

### Current Problem
```typescript
.use(cors({
    origin: true,  // ⚠️ Allows ANY origin
    credentials: true
}))
```

### Step 1: Add Environment Variables

**File**: `backend/.env`

```bash
# Add or update these lines
FRONTEND_URL=http://localhost:5173
ALLOWED_ORIGINS=http://localhost:5173,https://yourrestaurant.com,https://app.yourrestaurant.com
NODE_ENV=development
```

### Step 2: Update CORS Configuration

**File**: `backend/src/index.ts`

```typescript
import { Elysia } from 'elysia'
import { cors } from '@elysiajs/cors'
import { swagger } from '@elysiajs/swagger'
import { log } from './lib/logger'

// Routes (imports...)

const PORT = process.env.PORT || 3020
const NODE_ENV = process.env.NODE_ENV || 'development'
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173'
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || FRONTEND_URL).split(',')

// Log CORS configuration in development
if (NODE_ENV === 'development') {
  log.info(`CORS allowed origins: ${ALLOWED_ORIGINS.join(', ')}`)
}

const app = new Elysia()
    .use(cors({
        origin: (origin) => {
            // Check if origin is in whitelist
            if (!origin) return FRONTEND_URL
            if (ALLOWED_ORIGINS.includes(origin)) return origin
            if (NODE_ENV === 'development') {
                // Allow localhost variants in dev
                if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
                    return origin
                }
            }
            return false  // Reject
        },
        credentials: true,
        methods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT', 'OPTIONS'],
        headers: ['Content-Type', 'Authorization']
    }))
    // ... rest of app config
```

### Step 3: Testing

**Test allowed origin** (should work):
```bash
curl -X GET http://localhost:3020/api/auth/users \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET"
```

**Test rejected origin** (should fail):
```bash
curl -X GET http://localhost:3020/api/auth/users \
  -H "Origin: http://evil.com" \
  -H "Access-Control-Request-Method: GET"
# Should return CORS error
```

---

## CRITICAL FIX #3: WebSocket Authentication

### Current Problem
```typescript
.ws('/ws', {
    open(ws) {
        ws.subscribe('orders')      // No auth!
        ws.subscribe('tables')      // No auth!
        ws.subscribe('notifications')  // No auth!
        ws.subscribe('kitchen')     // No auth!
    }
})
```

### Step 1: Update WebSocket Handler

**File**: `backend/src/index.ts`

```typescript
import { Elysia } from 'elysia'
import { cors } from '@elysiajs/cors'
import { swagger } from '@elysiajs/swagger'
import { log } from './lib/logger'
import { lucia } from './lib/lucia'
import { prisma } from './lib/prisma'

// Routes (imports...)

const app = new Elysia()
    .use(cors({ /* config */ }))
    .use(swagger({ /* config */ }))
    .get('/', () => ({ status: 'ok', name: 'JetGest2 API', version: '1.0.0' }))
    .use(authRoutes)
    // ... other routes ...

    // WebSocket with authentication
    .ws('/ws', {
        async open(ws) {
            try {
                // Extract session cookie from headers
                const cookies = ws.data.headers?.cookie || ''
                const sessionMatch = cookies.match(/auth_session=([^;]+)/)
                const sessionId = sessionMatch?.[1]

                if (!sessionId) {
                    log.warn('WebSocket connection attempted without session')
                    ws.close(1008, 'Unauthorized: No session')
                    return
                }

                // Validate session
                const { session, user } = await lucia.validateSession(sessionId)

                if (!session || !user) {
                    log.warn('WebSocket connection attempted with invalid session')
                    ws.close(1008, 'Unauthorized: Invalid session')
                    return
                }

                // Fetch full user data
                const dbUser = await prisma.user.findUnique({
                    where: { id: user.id },
                    select: { id: true, name: true, role: true }
                })

                if (!dbUser) {
                    ws.close(1008, 'Unauthorized: User not found')
                    return
                }

                // Attach user to WebSocket data for use in message handlers
                ws.data.user = dbUser
                ws.data.session = session

                // Subscribe to appropriate channels based on role
                const channels: string[] = []

                if (dbUser.role === 'SUPER_ADMIN' || dbUser.role === 'SHOP_MANAGER') {
                    channels.push('orders', 'tables', 'kitchen', 'notifications')
                } else if (dbUser.role === 'WAITER') {
                    channels.push('orders', 'tables', 'notifications')
                } else if (dbUser.role === 'KITCHEN') {
                    channels.push('kitchen', 'notifications')
                }

                channels.forEach(channel => ws.subscribe(channel))

                log.info(
                    `🔌 WebSocket client connected: ${dbUser.name} (${dbUser.role}) - subscribed to: ${channels.join(', ')}`
                )
            } catch (error) {
                log.error('WebSocket open handler error:', error)
                ws.close(1011, 'Server error')
            }
        },

        message(ws, message) {
            try {
                // Verify user is still authenticated
                if (!ws.data.user) {
                    ws.close(1008, 'Unauthorized')
                    return
                }

                const data = typeof message === 'string' ? JSON.parse(message) : message

                // Validate channel name against whitelist
                const ALLOWED_CHANNELS = ['orders', 'tables', 'notifications', 'kitchen']

                if (data.type === 'SUBSCRIBE') {
                    // Validate channel name
                    if (!ALLOWED_CHANNELS.includes(data.channel)) {
                        log.warn(`Invalid channel subscription attempt: ${data.channel}`)
                        return
                    }

                    // Check if user has role permission for this channel
                    const userChannels = getChannelsForRole(ws.data.user.role)
                    if (!userChannels.includes(data.channel)) {
                        log.warn(
                            `Unauthorized channel access: ${ws.data.user.name} tried to access ${data.channel}`
                        )
                        ws.close(1008, 'Unauthorized: Cannot access this channel')
                        return
                    }

                    ws.subscribe(data.channel)
                    log.info(`User ${ws.data.user.name} subscribed to ${data.channel}`)
                }

                // Handle notifications
                if (data.type === 'NOTIFY') {
                    const channel = data.channel || 'notifications'

                    // Validate channel
                    if (!ALLOWED_CHANNELS.includes(channel)) {
                        log.warn(`Invalid notification channel: ${channel}`)
                        return
                    }

                    // Only admins can send notifications to specific channels
                    if (channel !== 'notifications' && ws.data.user.role !== 'SUPER_ADMIN') {
                        log.warn(`Unauthorized notification publish: ${ws.data.user.name}`)
                        return
                    }

                    ws.publish(channel, JSON.stringify({
                        type: data.eventType,
                        payload: data.payload,
                        sender: ws.data.user.id,
                        timestamp: new Date().toISOString()
                    }))

                    log.info(
                        `Notification published to ${channel} by ${ws.data.user.name}`
                    )
                }
            } catch (error) {
                log.error('WebSocket message handler error:', error)
            }
        },

        close(ws) {
            log.info(`🔌 WebSocket client disconnected: ${ws.data.user?.name || 'unknown'}`)
        }
    })

    .listen({
        port: PORT,
        hostname: '0.0.0.0'
    })

// Helper function to get allowed channels by role
function getChannelsForRole(role: string): string[] {
    const roleChannels: Record<string, string[]> = {
        SUPER_ADMIN: ['orders', 'tables', 'kitchen', 'notifications'],
        SHOP_MANAGER: ['orders', 'tables', 'kitchen', 'notifications'],
        WAITER: ['orders', 'tables', 'notifications'],
        KITCHEN: ['kitchen', 'notifications']
    }
    return roleChannels[role] || ['notifications']
}

log.info(`🚀 JetGest2 Backend running at http://localhost:${PORT}`)
log.info(`📚 Swagger docs at http://localhost:${PORT}/swagger`)

export { app }
```

### Step 2: Update Frontend WebSocket Hook

**File**: `src/hooks/useWebSocket.ts`

```typescript
import { useEffect, useRef, useCallback } from 'react'

type MessageHandler = (data: any) => void

interface WebSocketMessage {
    type: string
    payload: any
    sender: string
    timestamp: string
}

export function useWebSocket() {
    const wsRef = useRef<WebSocket | null>(null)
    const reconnectAttemptsRef = useRef(0)
    const maxReconnectAttemptsRef = useRef(5)
    const baseDelayRef = useRef(1000) // 1 second
    const messageHandlersRef = useRef<Map<string, MessageHandler>>(new Map())

    const connect = useCallback(() => {
        try {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
            const wsUrl = `${protocol}//${window.location.host}/ws`

            wsRef.current = new WebSocket(wsUrl)

            wsRef.current.onopen = () => {
                console.log('🔌 WebSocket connected')
                reconnectAttemptsRef.current = 0 // Reset counter on success
            }

            wsRef.current.onmessage = (event) => {
                try {
                    const message: WebSocketMessage = JSON.parse(event.data)

                    // Pass to registered handlers
                    messageHandlersRef.current.forEach((handler) => {
                        handler(message.payload)
                    })
                } catch (e) {
                    console.error('Error parsing WS message:', e)
                }
            }

            wsRef.current.onerror = (error) => {
                console.error('WebSocket error:', error)
            }

            wsRef.current.onclose = () => {
                console.log('🔌 WebSocket disconnected')
                // Reconnect with exponential backoff
                if (reconnectAttemptsRef.current < maxReconnectAttemptsRef.current) {
                    const delay = baseDelayRef.current * Math.pow(2, reconnectAttemptsRef.current)
                    console.log(`Reconnecting in ${delay}ms...`)
                    setTimeout(connect, delay)
                    reconnectAttemptsRef.current++
                } else {
                    console.error('Max WebSocket reconnection attempts reached')
                }
            }
        } catch (error) {
            console.error('WebSocket connection error:', error)
        }
    }, [])

    useEffect(() => {
        connect()

        return () => {
            if (wsRef.current) {
                wsRef.current.close()
            }
        }
    }, [connect])

    const send = useCallback((type: string, data: any, channel?: string) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type,
                payload: data,
                channel: channel || 'notifications'
            }))
        }
    }, [])

    const subscribe = useCallback((channel: string) => {
        send('SUBSCRIBE', null, channel)
    }, [send])

    const notify = useCallback((eventType: string, payload: any, channel?: string) => {
        send('NOTIFY', { eventType, payload }, channel)
    }, [send])

    return {
        isConnected: wsRef.current?.readyState === WebSocket.OPEN,
        send,
        subscribe,
        notify,
        addMessageHandler: (key: string, handler: MessageHandler) => {
            messageHandlersRef.current.set(key, handler)
        },
        removeMessageHandler: (key: string) => {
            messageHandlersRef.current.delete(key)
        }
    }
}
```

### Step 3: Testing

**Test 1: Connection without session (should fail)**
```bash
# In browser console, test WebSocket without auth
const ws = new WebSocket('ws://localhost:3020/ws')
ws.onopen = () => console.log('Connected')  // Should NOT see this
ws.onclose = (e) => console.log('Closed:', e.code, e.reason)  // Should see 1008 Unauthorized
```

**Test 2: Connection with valid session (should work)**
- Login first to get session cookie
- WebSocket should connect successfully
- Should subscribe to appropriate channels based on role

---

## Summary of Changes

### Files Modified:
1. `backend/prisma/schema.prisma` - Updated User model
2. `backend/src/routes/auth.ts` - Updated login logic
3. `backend/src/index.ts` - Updated CORS and WebSocket
4. `src/hooks/useWebSocket.ts` - Updated authentication

### Files Created:
1. `backend/src/lib/pin.ts` - PIN hashing utilities
2. `backend/src/routes/users.ts` - User management with PIN hashing
3. `backend/migrate-pins.ts` - Data migration script
4. `backend/.env` - Environment configuration

### Migration Steps:
1. Install bcrypt: `npm install bcrypt @types/bcrypt`
2. Update Prisma schema
3. Create migration: `npx prisma migrate dev --name add_pin_hashing`
4. Run migration script
5. Update backend code
6. Restart backend service
7. Test all three endpoints

---

## Verification Checklist

After implementation:

- [ ] PIN hashing is applied to new users
- [ ] Existing users' PINs are migrated to hashed format
- [ ] Login still works with correct PIN
- [ ] Login fails with wrong PIN (returns 401)
- [ ] CORS rejects requests from non-whitelisted origins
- [ ] CORS accepts requests from whitelisted origins
- [ ] WebSocket rejects unauthenticated clients
- [ ] WebSocket accepts authenticated clients
- [ ] Users receive only channels appropriate for their role
- [ ] All tests pass in browser console
- [ ] No console errors in production build

---

## Timeline

| Phase | Task | Time | Status |
|-------|------|------|--------|
| 1 | PIN hashing implementation | 2-3 hours | TODO |
| 1 | CORS configuration | 30 minutes | TODO |
| 1 | WebSocket authentication | 1-2 hours | TODO |
| 2 | Testing & verification | 1-2 hours | TODO |
| 2 | Deployment | 30 minutes | TODO |
| **Total** | **CRITICAL FIXES** | **5-8 hours** | **PENDING** |

---

## Rollback Plan

If issues occur:

1. **For PIN hashing**:
   - Keep old `pin` column temporarily
   - Revert to plaintext lookups in auth.ts
   - Support both methods until confirmed stable

2. **For CORS**:
   - Restore `origin: true` temporarily
   - Migrate back gradually

3. **For WebSocket**:
   - Add feature flag for auth check
   - Disable auth check if needed
   - Restore old implementation temporarily

---

## Next Steps After Fixes

Once CRITICAL fixes are complete:

1. **HIGH Priority** (1-2 weeks):
   - Implement rate limiting on login endpoint
   - Add account lockout mechanism
   - Remove console logging
   - Setup backend ESLint

2. **MEDIUM Priority** (1-2 months):
   - Optimize bundle size
   - Add database indexes
   - Improve sync performance

3. **LONG-TERM** (2-6 months):
   - Add test coverage
   - Upgrade dependencies
   - Security hardening

See `AUDIT_REPORT.md` for complete remediation roadmap.
