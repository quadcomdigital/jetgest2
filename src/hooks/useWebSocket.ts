import { useEffect, useRef, useCallback } from 'react'
import { useOrdersStore } from '../stores/useOrdersStore'
import { useTablesStore } from '../stores/useTablesStore'

// Get WebSocket URL with protocol support for both dev and production
const getWebSocketUrl = (): string => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    // Support environment variable for custom WS host, otherwise use current host with adjusted port
    const host = import.meta.env.VITE_WS_HOST || window.location.host.replace(':5173', ':3020')
    return `${protocol}//${host}/ws`
}

// Get session token from auth cookie
const getSessionToken = (): string | null => {
    const cookies = document.cookie.split(';')
    const authCookie = cookies.find(c => c.trim().startsWith('auth_session='))
    if (authCookie) {
        const value = authCookie.split('=')[1]
        return value ? decodeURIComponent(value) : null
    }
    return null
}

export function useWebSocket() {
    const ws = useRef<WebSocket | null>(null)
    const reconnectTimeout = useRef<NodeJS.Timeout>()
    const reconnectAttempts = useRef(0)
    const { fetchOrders } = useOrdersStore()
    const { fetchTables } = useTablesStore()

    const MAX_RECONNECT_DELAY = 30000 // 30 seconds
    const BASE_RECONNECT_DELAY = 3000 // 3 seconds

    const connect = useCallback(() => {
        if (ws.current?.readyState === WebSocket.OPEN) return

        // Check for session token before attempting connection
        const token = getSessionToken()
        if (!token) {
            console.warn('🔌 No auth token available - WebSocket connection deferred until login')
            return
        }

        const wsUrl = getWebSocketUrl()
        const wsUrlWithToken = `${wsUrl}?token=${token}`

        try {
            ws.current = new WebSocket(wsUrlWithToken)

            ws.current.onopen = () => {
                console.log('🔌 WebSocket connected')
                reconnectAttempts.current = 0 // Reset attempts on successful connection
            }

            ws.current.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data)

                    switch (data.type) {
                        case 'ORDER_CREATED':
                        case 'ORDER_UPDATED':
                        case 'KITCHEN_ORDER':
                            fetchOrders()
                            break
                        case 'TABLE_UPDATED':
                            fetchTables()
                            break
                    }
                } catch (e) {
                    console.error('WebSocket message error:', e)
                }
            }

            ws.current.onclose = () => {
                reconnectAttempts.current++
                // Exponential backoff: 3s, 6s, 12s, 24s, max 30s
                const delay = Math.min(
                    BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttempts.current - 1),
                    MAX_RECONNECT_DELAY
                )
                console.log(`🔌 WebSocket disconnected, reconnecting in ${delay / 1000}s... (attempt ${reconnectAttempts.current})`)
                reconnectTimeout.current = setTimeout(connect, delay)
            }

            ws.current.onerror = (error) => {
                console.error('WebSocket error:', error)
                ws.current?.close()
            }
        } catch (error) {
            console.error('Failed to create WebSocket:', error)
        }
    }, [fetchOrders, fetchTables])

    useEffect(() => {
        connect()

        return () => {
            if (reconnectTimeout.current) {
                clearTimeout(reconnectTimeout.current)
            }
            ws.current?.close()
        }
    }, [connect])

    const send = useCallback((data: unknown) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify(data))
        }
    }, [])

    return { send, ws: ws.current }
}
