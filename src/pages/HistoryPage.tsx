import React, { useEffect } from 'react'
import { useOrdersStore } from '../stores/useOrdersStore'
import HistoryView from '../../components/HistoryView'

export default function HistoryPage() {
    const { orders, fetchOrders } = useOrdersStore()

    useEffect(() => {
        fetchOrders()
    }, [fetchOrders])

    // Transform to match original component interface
    const ordersForComponent = orders.map(o => ({
        ...o,
        createdAt: new Date(o.createdAt),
        items: o.items || []
    }))

    return <HistoryView orders={ordersForComponent} />
}
