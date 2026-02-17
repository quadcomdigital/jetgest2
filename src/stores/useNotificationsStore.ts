import { create } from 'zustand'
import { log } from '../lib/logger'

export type NotificationType =
    | 'ORDER_READY'       // Piatto pronto dalla cucina
    | 'NEW_TAKEAWAY'      // Nuovo ordine asporto
    | 'TABLE_REQUEST'     // Tavolo richiede attenzione
    | 'NEW_ORDER'         // Nuovo ordine in cucina
    | 'PAYMENT_RECEIVED'  // Pagamento completato
    | 'LOW_STOCK'         // Stock basso

export interface Notification {
    id: string
    type: NotificationType
    title: string
    message: string
    timestamp: string
    read: boolean
    data?: any
}

interface NotificationsState {
    notifications: Notification[]
    unreadCount: number
    soundEnabled: boolean
    ws: WebSocket | null
    connected: boolean

    connect: () => void
    disconnect: () => void
    addNotification: (n: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void
    markAsRead: (id: string) => void
    markAllAsRead: () => void
    clearAll: () => void
    toggleSound: () => void
    sendNotification: (type: NotificationType, title: string, message: string, data?: any) => void
}

// Sound for notifications
const playNotificationSound = () => {
    try {
        const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleC1VlNj/2K5lLUWX3f/eoWsvNm+m4P/ksXAqI010pfPy3o9xQi1jhcLk5tGNb0Y6W4u06N3Lf2M4Omad2fPu1oh2Rz1djbjd2cx9YjpBX5a+3dnLeWA4P2Sd0e7myoJhPT1glsLe2syCZEJCYZfA29bGfWA+RGab0OngxoBkREVkmL7WzMd9XkJIZprN0tnHfV0/Smegzc/VxH1dPkxloMnOz8V6XDxOaKDIy8/EeVs6UGqgysvPw3laNVFqoMnLzsN4WTVTa5/Hy83BeVg0VGyfxsjLwHhYM1VtnsXGyr94VzRWbZ7ExMm+d1YzV26dw8PIvHZVMlhuncLCxrt2VDFZb5zBwcW6dVQwWnCbwL/EunRTL1txmr+/w7lzUy5ccZm+vsK4clItXXKYvb3Bt3FSK15zmLy8wLZwUSphc5e7u7+1b1AoYnSWurm+s25PJ2N1lbm4vbJtTiZkdpO4t7yxbE0mZXaTt7a7sGtMJWZ3krW1urBqSyRneJG0tLmuaUojaHiQs7O3rWhJImh5j7KytqxnSCFpeo6xsbWrZkcha3uNsLCzqmVHIGx8jK+vsKlkRh9sfIuurrCnY0YebX2KrK2upWJFHW5+iautrqRhRBxvfYmqq6yjYEMbb4CHqaqsoV9CG3CAhqipq59eQRpxgYWnp6qdXkAZcoKEpqapnF0/GHKCg6WlqJtcPhdzhIKkpKeaWz4WdIWBoaOmmVo9FXWGgJ+jpZhZPBR2h3+do6SXWDsUd4h+nKKjllc6E3iJfZuhoZVWOhJ5iX2an6GUVTkReop8mZ6gk1Q4EXuLe5idoJJTNxB8jHqXnJ+RUjcPfY16lZufkFE2D36Oepabn49QNQ6Aj3mVmp6OUDUP')
        audio.volume = 0.5
        audio.play().catch(() => { })
    } catch (e) { }
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
    notifications: [],
    unreadCount: 0,
    soundEnabled: true,
    ws: null,
    connected: false,

    connect: () => {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const wsUrl = `${protocol}//${window.location.hostname}:3020/ws`

        const ws = new WebSocket(wsUrl)

        ws.onopen = () => {
            log.ws('Notifications WebSocket connected')
            set({ connected: true })
            // Subscribe to notifications channel
            ws.send(JSON.stringify({ type: 'SUBSCRIBE', channel: 'notifications' }))
            ws.send(JSON.stringify({ type: 'SUBSCRIBE', channel: 'kitchen' }))
        }

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data)
                if (data.type && ['ORDER_READY', 'NEW_TAKEAWAY', 'TABLE_REQUEST', 'NEW_ORDER', 'PAYMENT_RECEIVED', 'LOW_STOCK'].includes(data.type)) {
                    get().addNotification({
                        type: data.type,
                        title: data.payload?.title || getNotificationTitle(data.type),
                        message: data.payload?.message || '',
                        data: data.payload
                    })
                }
            } catch (e) {
                console.error('Failed to parse WS message:', e)
            }
        }

        ws.onclose = () => {
            log.ws('Notifications WebSocket disconnected')
            set({ connected: false, ws: null })
            // Auto-reconnect after 5 seconds
            setTimeout(() => {
                if (!get().connected) {
                    get().connect()
                }
            }, 5000)
        }

        ws.onerror = (err) => {
            console.error('WebSocket error:', err)
        }

        set({ ws })
    },

    disconnect: () => {
        const { ws } = get()
        if (ws) {
            ws.close()
            set({ ws: null, connected: false })
        }
    },

    addNotification: (n) => {
        const notification: Notification = {
            ...n,
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            read: false
        }

        set((state) => ({
            notifications: [notification, ...state.notifications].slice(0, 50), // Keep last 50
            unreadCount: state.unreadCount + 1
        }))

        // Play sound
        if (get().soundEnabled) {
            playNotificationSound()
        }
    },

    markAsRead: (id) => {
        set((state) => ({
            notifications: state.notifications.map(n =>
                n.id === id ? { ...n, read: true } : n
            ),
            unreadCount: Math.max(0, state.unreadCount - 1)
        }))
    },

    markAllAsRead: () => {
        set((state) => ({
            notifications: state.notifications.map(n => ({ ...n, read: true })),
            unreadCount: 0
        }))
    },

    clearAll: () => {
        set({ notifications: [], unreadCount: 0 })
    },

    toggleSound: () => {
        set((state) => ({ soundEnabled: !state.soundEnabled }))
    },

    sendNotification: (type, title, message, data) => {
        const { ws } = get()
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                type: 'NOTIFY',
                channel: type === 'ORDER_READY' ? 'notifications' : 'kitchen',
                eventType: type,
                payload: { title, message, ...data }
            }))
        }
    }
}))

// Helper to get default titles
function getNotificationTitle(type: NotificationType): string {
    switch (type) {
        case 'ORDER_READY': return '🍽️ Piatto Pronto!'
        case 'NEW_TAKEAWAY': return '📦 Nuovo Asporto'
        case 'TABLE_REQUEST': return '🔔 Richiesta Tavolo'
        case 'NEW_ORDER': return '📋 Nuova Comanda'
        case 'PAYMENT_RECEIVED': return '💳 Pagamento Ricevuto'
        case 'LOW_STOCK': return '⚠️ Stock Basso'
        default: return '🔔 Notifica'
    }
}
