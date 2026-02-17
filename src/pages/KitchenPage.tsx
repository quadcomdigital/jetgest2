import React, { useEffect, useState, useCallback } from 'react'
import { useOrdersStore } from '../stores/useOrdersStore'
import { useKitchenSound } from '../hooks/useKitchenSound'
import { useNotificationsStore } from '../stores/useNotificationsStore'
import { log } from '../lib/logger'

type FilterType = 'ALL' | 'TABLES' | 'TAKEAWAY'

const COURSE_ORDER = ['ANTIPASTI', 'PRIMI', 'SECONDI', 'CONTORNI', 'DESSERT', 'BEVANDE', 'ALTRO']

export default function KitchenPage() {
    const { orders, isLoading, fetchKitchenOrders, markItemReady, markAllReady, updateStatus } = useOrdersStore()
    const { sendNotification, connect } = useNotificationsStore()
    const [filter, setFilter] = useState<FilterType>('ALL')
    const [soundEnabled, setSoundEnabled] = useState(true)

    const handleNewOrder = useCallback(() => {
        fetchKitchenOrders()
    }, [fetchKitchenOrders])

    const { isConnected } = useKitchenSound({
        enabled: soundEnabled,
        onNewOrder: handleNewOrder
    })

    useEffect(() => {
        fetchKitchenOrders()
        // Poll every 15 seconds as backup
        const interval = setInterval(fetchKitchenOrders, 15000)
        return () => clearInterval(interval)
    }, [fetchKitchenOrders])

    const filteredOrders = orders
        .filter(order => {
            if (filter === 'ALL') return true
            if (filter === 'TABLES') return !order.isTakeaway
            if (filter === 'TAKEAWAY') return order.isTakeaway
            return true
        })
        .sort((a, b) => {
            // Sort by creation date: oldest first (ascending)
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        })

    const formatTime = (dateString?: string) => {
        if (!dateString) return '--:--'
        return new Date(dateString).toLocaleTimeString('it-IT', {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const getOrderAge = (createdAt: string) => {
        const created = new Date(createdAt)
        const now = new Date()
        const diff = now.getTime() - created.getTime()
        const minutes = Math.floor(diff / 60000)

        if (minutes < 5) return { text: `${minutes}m`, color: 'text-green-600 bg-green-50' }
        if (minutes < 15) return { text: `${minutes}m`, color: 'text-yellow-600 bg-yellow-50' }
        return { text: `${minutes}m`, color: 'text-red-600 bg-red-50 animate-pulse' }
    }

    const groupItemsByCourse = (items: typeof orders[0]['items']) => {
        const grouped: Record<string, typeof items> = {}

        items.forEach(item => {
            const course = item.course || 'ALTRO'
            if (!grouped[course]) grouped[course] = []
            grouped[course].push(item)
        })

        // Sort by course order
        return COURSE_ORDER
            .filter(course => grouped[course])
            .map(course => ({ course, items: grouped[course] }))
    }

    const handleItemToggle = async (orderId: string, itemId: string, currentState: boolean) => {
        await markItemReady(orderId, itemId, !currentState)
    }

    const handleMarkAllReady = async (orderId: string) => {
        try {
            await markAllReady(orderId)

            // Find the order to get table/customer info
            const order = orders.find(o => o.id === orderId)
            if (order) {
                const identifier = order.isTakeaway
                    ? order.customerName || 'Asporto'
                    : `Tavolo ${order.tableNumber}`

                // Send notification to sala
                sendNotification(
                    'ORDER_READY',
                    '🍽️ Piatto Pronto!',
                    `Ordine per ${identifier} è pronto da servire`,
                    { orderId, tableNumber: order.tableNumber, isTakeaway: order.isTakeaway }
                )
            }
        } catch (e) {
            log.error('Failed to mark all ready:', e)
        }
    }

    const handleReprint = async (orderId: string) => {
        try {
            const response = await fetch('/api/print/kitchen-ticket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId })
            })
            if (!response.ok) throw new Error('Reprint failed')
            alert('Ristampa inviata alla stampante!')
        } catch (e) {
            log.error('Reprint failed:', e)
            alert('Errore nella ristampa')
        }
    }

    const allItemsReady = (items: typeof orders[0]['items']) => {
        return items.every(item => item.isReadyToServe)
    }

    return (
        <div className="flex-1 overflow-y-auto p-2 md:p-6 lg:p-8 custom-scrollbar bg-[#fafafa]">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-center justify-between mb-2 md:mb-6 gap-2 md:gap-4">
                    <div className="flex items-center gap-2 md:gap-4">
                        <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg">
                            <i className="fa-solid fa-fire-burner text-white text-base md:text-xl"></i>
                        </div>
                        <div>
                            <h1 className="text-lg md:text-3xl font-black text-gray-900">
                                Cucina
                            </h1>
                            <p className="text-gray-500 font-medium text-[10px] md:text-sm">
                                {orders.length} ordini in coda
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 md:gap-2 items-center">
                        {/* Sound Toggle */}
                        <button
                            onClick={() => setSoundEnabled(!soundEnabled)}
                            className={`px-2.5 md:px-4 py-1.5 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold flex items-center gap-1.5 md:gap-2 transition-all ${soundEnabled
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-500'
                                }`}
                        >
                            <i className={`fa-solid ${soundEnabled ? 'fa-bell' : 'fa-bell-slash'} text-[10px] md:text-xs`}></i>
                            <span className="hidden sm:inline">{soundEnabled ? 'Suono ON' : 'Suono OFF'}</span>
                            {soundEnabled && isConnected && (
                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                            )}
                        </button>

                        {/* Filters */}
                        {[
                            { key: 'ALL', label: 'Tutti', icon: 'fa-list' },
                            { key: 'TABLES', label: 'Tavoli', icon: 'fa-chair' },
                            { key: 'TAKEAWAY', label: 'Asporto', icon: 'fa-bag-shopping' }
                        ].map(f => (
                            <button
                                key={f.key}
                                onClick={() => setFilter(f.key as FilterType)}
                                className={`px-2.5 md:px-4 py-1.5 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 md:gap-2 transition-all ${filter === f.key
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'
                                    }`}
                            >
                                <i className={`fa-solid ${f.icon} text-[10px] md:text-xs`}></i>
                                <span className="hidden sm:inline">{f.label}</span>
                            </button>
                        ))}

                        {/* Sync Button */}
                        <button
                            onClick={() => fetchKitchenOrders()}
                            disabled={isLoading}
                            className="p-2 md:p-2.5 rounded-lg md:rounded-xl bg-white border border-gray-100 text-gray-400 hover:text-gray-900 transition-all active:scale-95 disabled:opacity-50"
                            title="Sincronizza"
                        >
                            <i className={`fa-solid fa-rotate text-[10px] md:text-xs ${isLoading ? 'animate-spin' : ''}`}></i>
                        </button>
                    </div>
                </header>

                {/* Loading */}
                {isLoading && orders.length === 0 && (
                    <div className="flex justify-center py-12">
                        <div className="w-8 h-8 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
                    </div>
                )}

                {/* Orders Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
                    {filteredOrders.length === 0 && !isLoading && (
                        <div className="col-span-full py-20 text-center">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <i className="fa-solid fa-fire-burner text-3xl text-gray-300"></i>
                            </div>
                            <p className="font-bold text-gray-400 uppercase text-xs tracking-widest">
                                Nessun ordine in cucina
                            </p>
                            <p className="text-gray-400 text-sm mt-2">
                                Gli ordini appariranno qui quando vengono inviati
                            </p>
                        </div>
                    )}

                    {filteredOrders.map(order => {
                        const orderAge = getOrderAge(order.createdAt)
                        const groupedItems = groupItemsByCourse(order.items)
                        const isAllReady = allItemsReady(order.items)

                        return (
                            <div
                                key={order.id}
                                className={`bg-white/90 backdrop-blur-xl rounded-2xl shadow-lg border overflow-hidden transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-2xl ${isAllReady
                                    ? 'border-green-300 ring-2 ring-green-100'
                                    : order.isTakeaway
                                        ? 'border-orange-200'
                                        : 'border-blue-200'
                                    }`}
                            >
                                {/* Header */}
                                <div className={`px-3 md:px-4 py-2 md:py-3 ${order.isTakeaway
                                    ? 'bg-gradient-to-r from-orange-50 to-orange-100'
                                    : 'bg-gradient-to-r from-blue-50 to-blue-100'
                                    }`}>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-1.5 md:gap-2">
                                                <span className={`text-base md:text-lg ${order.isTakeaway ? 'text-orange-600' : 'text-blue-600'}`}>
                                                    {order.isTakeaway ? '🛍️' : '🪑'}
                                                </span>
                                                <span className="font-black text-sm md:text-base text-gray-900">
                                                    {order.isTakeaway
                                                        ? order.customerName || 'Asporto'
                                                        : `Tavolo ${order.tableNumber}`
                                                    }
                                                </span>
                                            </div>
                                            <p className="text-[10px] md:text-xs text-gray-500 font-medium mt-0.5">
                                                {formatTime(order.createdAt)}
                                                {order.isTakeaway && order.pickupTime && (
                                                    <span className="ml-2 font-bold text-orange-600">
                                                        → {formatTime(order.pickupTime)}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                        <span className={`px-2 py-1 rounded-lg text-[10px] font-black ${orderAge.color}`}>
                                            {orderAge.text}
                                        </span>
                                    </div>
                                </div>

                                {/* Items grouped by course */}
                                <div className="p-2 space-y-2 max-h-[300px] overflow-y-auto no-scrollbar">
                                    {groupedItems.map(({ course, items }) => (
                                        <div key={course}>
                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                                                {course}
                                            </p>
                                            <div className="space-y-1.5">
                                                {items.map(item => (
                                                    <button
                                                        key={item.id}
                                                        onClick={() => handleItemToggle(order.id, item.id, item.isReadyToServe)}
                                                        className={`w-full flex items-center gap-2 p-2 rounded-xl transition-all text-left ${item.isReadyToServe
                                                            ? 'bg-green-50 text-green-700'
                                                            : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                                                            }`}
                                                    >
                                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 transition-all ${item.isReadyToServe
                                                            ? 'bg-green-500 text-white'
                                                            : 'bg-white border-2 border-gray-200'
                                                            }`}>
                                                            {item.isReadyToServe && (
                                                                <i className="fa-solid fa-check text-xs"></i>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className={`font-bold text-sm truncate ${item.isReadyToServe ? 'line-through opacity-60' : ''
                                                                }`}>
                                                                <span className="text-gray-400 mr-1">{item.quantity}x</span>
                                                                {item.product?.name || 'Prodotto'}
                                                            </p>
                                                            {item.variationName && (
                                                                <p className="text-[10px] text-gray-400">{item.variationName}</p>
                                                            )}
                                                            {item.notes && (
                                                                <p className="text-[10px] text-orange-500 font-medium">📝 {item.notes}</p>
                                                            )}
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Footer */}
                                <div className="p-2 md:p-3 border-t border-gray-100 bg-gray-50 flex flex-col gap-1.5 md:gap-2">
                                    {!isAllReady ? (
                                        <button
                                            onClick={() => handleMarkAllReady(order.id)}
                                            className="w-full py-2 md:py-2.5 bg-gray-900 text-white rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest hover:bg-gray-800 transition-colors active:scale-[0.98]"
                                        >
                                            <i className="fa-solid fa-check-double mr-1.5"></i>
                                            Pronto
                                        </button>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2 py-2 text-green-600">
                                            <i className="fa-solid fa-circle-check text-lg"></i>
                                            <span className="font-black text-xs uppercase tracking-widest">
                                                Ordine Completo
                                            </span>
                                        </div>
                                    )}

                                    <button
                                        onClick={() => handleReprint(order.id)}
                                        className="w-full py-2 border border-gray-200 text-gray-400 hover:text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                                    >
                                        <i className="fa-solid fa-print"></i>
                                        Ristampa Comanda
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>

                {/* Quick link to Inventory */}
                <div className="mt-8 text-center">
                    <a
                        href="/inventory"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-2xl text-gray-600 hover:bg-gray-50 transition-colors text-sm font-bold"
                    >
                        <i className="fa-solid fa-puzzle-piece text-purple-500"></i>
                        Gestisci Ingredienti (BOM)
                    </a>
                </div>
            </div>
        </div>
    )
}
