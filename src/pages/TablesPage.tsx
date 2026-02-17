import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTablesStore } from '../stores/useTablesStore'
import { useOrdersStore } from '../stores/useOrdersStore'
import { FloorPlanV2 } from '../components/ui'
import { log } from '../lib/logger'

export default function TablesPage() {
    const navigate = useNavigate()
    const { tables, fetchTables, isLoading: tablesLoading } = useTablesStore()
    const { orders, fetchOrders } = useOrdersStore()

    useEffect(() => {
        fetchTables()
        fetchOrders()
    }, [fetchTables, fetchOrders])

    const handleTableSelect = (tableId: string, tableNumber: number) => {
        navigate(`/orders/${tableId}`)
    }

    const handleTableStatusChange = async (tableId: string, status: string) => {
        try {
            await useTablesStore.getState().updateTableStatus(tableId, status as any)
            log.success('Table status updated successfully')
        } catch (error) {
            log.error('Failed to update table status:', error)
        }
    }

    // Transform orders for component
    const ordersForComponent = orders.map(o => ({
        ...o,
        createdAt: new Date(o.createdAt),
        items: o.items || []
    }))

    return (
        <FloorPlanV2
            tables={tables}
            orders={ordersForComponent}
            onTableSelect={handleTableSelect}
            onTableStatusChange={handleTableStatusChange}
            isLoading={tablesLoading}
        />
    )
}
