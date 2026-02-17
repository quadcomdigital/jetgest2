import React, { useEffect } from 'react'
import { useAuthStore, useProductsStore, useCategoriesStore, useTablesStore, useOrdersStore, useSettingsStore, useCustomersStore } from '../stores'
import { useWebSocket } from '../hooks/useWebSocket'
import { useNetworkStatus } from '../hooks/useNetworkStatus'
import { useNetworkStore } from '../stores/useNetworkStore'
import { useToastStore } from '../stores/useToastStore'
import { syncManager } from '../services/syncManager'
import { t } from '../lib/i18n'

interface Props {
    children: React.ReactNode
}

/**
 * AppProvider initializes all stores and WebSocket connection on app load.
 * Wrap your main App component with this.
 */
export function AppProvider({ children }: Props) {
    const { checkSession, user } = useAuthStore()
    const { fetchProducts } = useProductsStore()
    const { fetchCategories } = useCategoriesStore()
    const { fetchTables } = useTablesStore()
    const { fetchOrders } = useOrdersStore()
    const { fetchSettings } = useSettingsStore()
    const { fetchCustomers } = useCustomersStore()

    // Network status monitoring
    const networkStatus = useNetworkStatus()
    const { setOnline, isOnline: wasOnline, pendingCount } = useNetworkStore()
    const { addToast } = useToastStore()

    // Initialize WebSocket connection
    useWebSocket()

    // Update network store when status changes
    useEffect(() => {
        const isOnline = networkStatus.isOnline
        const previousOnline = wasOnline
        setOnline(isOnline)

        // Show toast on status change
        if (isOnline && !previousOnline) {
            addToast({
                type: 'success',
                message: pendingCount > 0 
                    ? t('network.connectedWithSync', { count: pendingCount })
                    : t('network.connected'),
                duration: 3000
            })
            
            // Auto-trigger sync when coming back online
            if (pendingCount > 0) {
                syncManager.processSyncQueue()
            }
        } else if (!isOnline && previousOnline) {
            addToast({
                type: 'warning',
                message: t('network.offline'),
                duration: 5000
            })
        }
    }, [networkStatus.isOnline, setOnline, wasOnline, pendingCount, addToast])

    // Check session on mount
    useEffect(() => {
        checkSession()
    }, [checkSession])

    // Fetch data when user is logged in
    useEffect(() => {
        if (user) {
            fetchProducts()
            fetchCategories()
            fetchTables()
            fetchOrders()
            fetchSettings()
            fetchCustomers()
        }
    }, [user, fetchProducts, fetchCategories, fetchTables, fetchOrders, fetchSettings, fetchCustomers])

    return <>{children}</>
}
