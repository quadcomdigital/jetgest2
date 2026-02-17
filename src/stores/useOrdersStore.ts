import { create } from 'zustand'
import { api } from '../services/api'
import { db } from '../lib/db'
import { syncManager } from '../services/syncManager'
import { useNetworkStore } from './useNetworkStore'
import { log } from '../lib/logger'

interface Order {
    id: string
    tableId?: string
    tableNumber?: number
    customerName?: string
    isTakeaway: boolean
    pickupTime?: string
    guests?: number
    items: OrderItem[]
    total: number
    paymentMethod?: 'CASH' | 'CARD'
    notes?: string
    status: 'PENDING' | 'READY' | 'COMPLETED' | 'REFUNDED' | 'AWAITING_PAYMENT'
    createdAt: string
}

interface OrderItem {
    id: string
    productId: string
    product?: { id: string; name: string; price: number }
    quantity: number
    course: string
    selectedModifiers: string[]
    variationName?: string
    variationPrice?: number
    notes?: string
    isSentToKitchen: boolean
    isReadyToServe: boolean
    readyAt?: string
}

interface OrdersState {
    orders: Order[]
    isLoading: boolean
    error: string | null
    fetchOrders: (filters?: { status?: string; tableId?: string }) => Promise<Order[]>
    fetchKitchenOrders: () => Promise<void>
    fetchTakeawayOrders: () => Promise<void>
    createOrder: (data: Partial<Order>) => Promise<Order>
    addItemsToOrder: (orderId: string, items: any[]) => Promise<Order>
    updateOrderForCheckout: (orderId: string, data: any) => Promise<Order>
    updateStatus: (id: string, status: Order['status']) => Promise<void>
    sendToKitchen: (id: string) => Promise<void>
    markAllReady: (id: string) => Promise<void>
    markItemReady: (orderId: string, itemId: string, ready: boolean) => Promise<void>
    getOrderByTable: (tableId: string) => Order | undefined
    updateOrderFromWS: (order: Order) => void
    removeOrderItem: (orderId: string, itemId: string) => Promise<{ orderDeleted?: boolean } | Order>
    syncOfflineOrders: () => Promise<void>
}

export const useOrdersStore = create<OrdersState>((set, get) => ({
    orders: [],
    isLoading: false,
    error: null,

    fetchOrders: async (filters) => {
        set({ isLoading: true, error: null })
        try {
            const params = new URLSearchParams(filters as Record<string, string>)
            const orders = await api.get<Order[]>(`/orders?${params}`)

            // Background update local DB with timestamps
            await db.orders.clear()
            await db.orders.bulkPut(orders.map(o => ({
                id: o.id,
                tableId: o.tableId || '',
                items: o.items,
                total: o.total,
                status: o.status,
                createdAt: new Date(o.createdAt),
                updatedAt: new Date(o.createdAt).getTime(),
                synced: true
            })))

            set({ orders, isLoading: false })
            return orders
        } catch (err: any) {
            const localOrders = await db.orders.toArray()
            if (localOrders.length > 0) {
                console.warn('📴 Offline: Loading orders from IndexedDB')
                const mapped: Order[] = localOrders.map(lo => ({
                    ...lo,
                    createdAt: lo.createdAt.toISOString()
                })) as any
                set({ orders: mapped, isLoading: false })
                return mapped
            }
            set({ error: err.message, isLoading: false })
            throw err
        }
    },

    fetchKitchenOrders: async () => {
        set({ isLoading: true })
        try {
            const orders = await api.get<Order[]>('/orders/kitchen')
            set({ orders, isLoading: false })
        } catch (e) {
            const local = await db.orders.where('status').equals('PENDING').toArray()
            set({ orders: local.map(o => ({ ...o, createdAt: o.createdAt.toISOString() })) as any, isLoading: false })
        }
    },

    fetchTakeawayOrders: async () => {
        set({ isLoading: true })
        try {
            const orders = await api.get<Order[]>('/orders/takeaway')
            set({ orders, isLoading: false })
        } catch (e) {
            set({ isLoading: false })
        }
    },

    createOrder: async (data) => {
        const isOnline = useNetworkStore.getState().isOnline
        const now = Date.now()

        if (!isOnline) {
            // Offline mode: create local order and queue for sync
            const tempId = `temp-${Date.now()}`
            const localOrder: any = {
                ...data,
                id: tempId,
                status: 'PENDING',
                createdAt: new Date().toISOString(),
                items: data.items || [],
                total: data.total || 0,
                updatedAt: now
            }
            
            await db.orders.put({
                ...localOrder,
                tableId: localOrder.tableId || '',
                createdAt: new Date(localOrder.createdAt),
                synced: false,
                updatedAt: now
            })

            // Add to sync queue
            await syncManager.addToQueue('CREATE_ORDER', tempId, localOrder, now)

            set({ orders: [localOrder, ...get().orders] })
            log.sync('Offline: Order queued for sync', tempId)
            return localOrder
        }

        // Online mode: direct API call
        try {
            const order = await api.post<Order>('/orders', data)
            const serverUpdatedAt = new Date(order.createdAt).getTime()
            
            await db.orders.put({
                id: order.id,
                tableId: order.tableId || '',
                items: order.items,
                total: order.total,
                status: order.status,
                createdAt: new Date(order.createdAt),
                synced: true,
                updatedAt: serverUpdatedAt
            })
            
            set({ orders: [order, ...get().orders] })
            return order
        } catch (err: any) {
            // Network error during online attempt - fallback to offline mode
            console.warn('⚠️ Create order failed, falling back to offline mode')
            const tempId = `temp-${Date.now()}`
            const localOrder: any = {
                ...data,
                id: tempId,
                status: 'PENDING',
                createdAt: new Date().toISOString(),
                items: data.items || [],
                total: data.total || 0,
                updatedAt: now
            }
            
            await db.orders.put({
                ...localOrder,
                tableId: localOrder.tableId || '',
                createdAt: new Date(localOrder.createdAt),
                synced: false,
                updatedAt: now
            })

            await syncManager.addToQueue('CREATE_ORDER', tempId, localOrder, now)
            set({ orders: [localOrder, ...get().orders] })
            return localOrder
        }
    },

    addItemsToOrder: async (orderId, items) => {
        const order = await api.post<Order>(`/orders/${orderId}/items`, { items })
        set({ orders: get().orders.map(o => o.id === orderId ? order : o) })
        return order
    },

    updateOrderForCheckout: async (orderId, data) => {
        const isOnline = useNetworkStore.getState().isOnline
        const now = Date.now()

        if (!isOnline) {
            // Offline: update local and queue
            const order = get().orders.find(o => o.id === orderId)
            if (order) {
                const updated = { ...order, ...data, updatedAt: now }
                
                await db.orders.update(orderId, {
                    ...data,
                    synced: false,
                    updatedAt: now
                })

                await syncManager.addToQueue('UPDATE_ORDER', orderId, data, now)
                
                set({ orders: get().orders.map(o => o.id === orderId ? updated as Order : o) })
                return updated as Order
            }
            throw new Error('Order not found')
        }

        // Online: direct API call
        try {
            const order = await api.patch<Order>(`/orders/${orderId}`, data)
            const serverUpdatedAt = new Date(order.createdAt).getTime()
            
            await db.orders.update(orderId, {
                synced: true,
                updatedAt: serverUpdatedAt
            })
            
            set({ orders: get().orders.map(o => o.id === orderId ? order : o) })
            return order
        } catch (err: any) {
            // Fallback to offline
            console.warn('⚠️ Update order failed, queuing for sync')
            const order = get().orders.find(o => o.id === orderId)
            if (order) {
                const updated = { ...order, ...data, updatedAt: now }
                await db.orders.update(orderId, { ...data, synced: false, updatedAt: now })
                await syncManager.addToQueue('UPDATE_ORDER', orderId, data, now)
                set({ orders: get().orders.map(o => o.id === orderId ? updated as Order : o) })
                return updated as Order
            }
            throw err
        }
    },

    updateStatus: async (id, status) => {
        const order = await api.patch<Order>(`/orders/${id}/status`, { status })
        set({ orders: get().orders.map(o => o.id === id ? order : o) })
    },

    sendToKitchen: async (id) => {
        const order = await api.post<Order>(`/orders/${id}/send-to-kitchen`)
        set({ orders: get().orders.map(o => o.id === id ? order : o) })
    },

    markAllReady: async (id) => {
        const order = await api.post<Order>(`/orders/${id}/ready-all`)
        set({ orders: get().orders.map(o => o.id === id ? order : o) })
    },

    markItemReady: async (orderId, itemId, ready) => {
        const order = await api.patch<Order>(`/orders/${orderId}/items/${itemId}/ready`, { ready })
        set({ orders: get().orders.map(o => o.id === orderId ? order : o) })
    },

    getOrderByTable: (tableId) => {
        return get().orders.find(o => o.tableId === tableId && o.status === 'PENDING')
    },

    updateOrderFromWS: (order) => {
        const exists = get().orders.find(o => o.id === order.id)
        if (exists) {
            set({ orders: get().orders.map(o => o.id === order.id ? order : o) })
        } else {
            set({ orders: [order, ...get().orders] })
        }
    },

    removeOrderItem: async (orderId, itemId) => {
        const response: any = await api.delete(`/orders/${orderId}/items/${itemId}`)
        if (response.orderDeleted) {
            set({ orders: get().orders.filter(o => o.id !== orderId) })
        } else {
            set({ orders: get().orders.map(o => o.id === orderId ? response : o) })
        }
        return response
    },

    syncOfflineOrders: async () => {
        log.sync('Triggering sync via SyncManager...')
        await syncManager.processSyncQueue()
    }
}))
