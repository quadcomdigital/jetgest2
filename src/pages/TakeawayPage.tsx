import React, { useEffect, useState } from 'react'
import { useOrdersStore } from '../stores/useOrdersStore'

type OrderStatus = 'PENDING' | 'READY' | 'COMPLETED'

export default function TakeawayPage() {
    const { orders, isLoading, fetchTakeawayOrders, updateStatus } = useOrdersStore()
    const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'READY'>('ALL')

    useEffect(() => {
        fetchTakeawayOrders()
        // Poll every 30 seconds for updates
        const interval = setInterval(fetchTakeawayOrders, 30000)
        return () => clearInterval(interval)
    }, [fetchTakeawayOrders])

    const filteredOrders = orders.filter(order => {
        if (filter === 'ALL') return true
        return order.status === filter
    })

    const getTimeRemaining = (pickupTime?: string) => {
        if (!pickupTime) return null
        const pickup = new Date(pickupTime)
        const now = new Date()
        const diff = pickup.getTime() - now.getTime()

        if (diff <= 0) return { text: 'Ora!', isUrgent: true, isPast: true }

        const minutes = Math.floor(diff / 60000)
        if (minutes < 30) return { text: `${minutes} min`, isUrgent: true, isPast: false }
        if (minutes < 60) return { text: `${minutes} min`, isUrgent: false, isPast: false }

        const hours = Math.floor(minutes / 60)
        const remainingMins = minutes % 60
        return { text: `${hours}h ${remainingMins}m`, isUrgent: false, isPast: false }
    }

    const formatTime = (dateString?: string) => {
        if (!dateString) return '--:--'
        return new Date(dateString).toLocaleTimeString('it-IT', {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
        await updateStatus(orderId, newStatus)
        fetchTakeawayOrders()
    }

    return (
        <div className="flex-1 overflow-y-auto p-2 md:p-6 lg:p-8 custom-scrollbar bg-[#fafafa]">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <header className="flex flex-col md:flex-row md:items-center justify-between mb-2 md:mb-6 gap-2 md:gap-4">
                    <div>
                        <h1 className="text-lg md:text-3xl font-black text-gray-900 flex items-center gap-2">
                            <span className="hidden md:flex w-10 h-10 bg-orange-100 rounded-2xl items-center justify-center">
                                <i className="fa-solid fa-bag-shopping text-orange-600"></i>
                            </span>
                            Asporto
                        </h1>
                        <p className="text-[10px] md:text-sm text-gray-500 font-medium mt-0.5 md:mt-1">Gestione coda ordini da ritirare</p>
                    </div>

                    {/* Filters */}
                    <div className="flex gap-2">
                        {[
                            { key: 'ALL', label: 'Tutti', icon: 'fa-list' },
                            { key: 'PENDING', label: 'In preparazione', icon: 'fa-clock' },
                            { key: 'READY', label: 'Pronti', icon: 'fa-check' }
                        ].map(f => (
                            <button
                                key={f.key}
                                onClick={() => setFilter(f.key as typeof filter)}
                                className={`px-2.5 md:px-4 py-1.5 md:py-2.5 rounded-lg md:rounded-xl text-[10px] md:text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 md:gap-2 transition-all ${filter === f.key
                                    ? 'bg-orange-600 text-white shadow-lg shadow-orange-200'
                                    : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'
                                    }`}
                            >
                                <i className={`fa-solid ${f.icon} text-[10px] md:text-xs`}></i>
                                <span className="hidden sm:inline">{f.label}</span>
                            </button>
                        ))}
                    </div>
                </header>

                {/* Loading */}
                {isLoading && (
                    <div className="flex justify-center py-12">
                        <div className="w-8 h-8 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
                    </div>
                )}

                {/* Orders Grid */}
                {!isLoading && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-4">
                        {filteredOrders.length === 0 && (
                            <div className="col-span-full py-20 text-center">
                                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <i className="fa-solid fa-bag-shopping text-3xl text-gray-300"></i>
                                </div>
                                <p className="font-bold text-gray-400 uppercase text-xs tracking-widest">
                                    Nessun ordine asporto
                                </p>
                            </div>
                        )}

                        {filteredOrders.map(order => {
                            const timeRemaining = getTimeRemaining(order.pickupTime)

                            return (
                                <div
                                    key={order.id}
                                    className={`bg-white/90 backdrop-blur-xl rounded-2xl md:rounded-3xl shadow-lg border overflow-hidden transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-2xl ${order.status === 'READY'
                                        ? 'border-green-200 ring-2 ring-green-100'
                                        : 'border-gray-100'
                                        }`}
                                >
                                    {/* Header */}
                                    <div className="p-3 md:p-5 pb-2 md:pb-4">
                                        <div className="flex justify-between items-start mb-2 md:mb-3">
                                            <div>
                                                <h3 className="text-base md:text-lg font-black text-gray-900">
                                                    {order.customerName || 'Cliente'}
                                                </h3>
                                                <p className="text-[9px] md:text-xs font-bold text-gray-400 uppercase tracking-wider mt-0.5">
                                                    #{order.id.slice(-4)} • {formatTime(order.createdAt)}
                                                </p>
                                            </div>
                                            <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${order.status === 'READY'
                                                ? 'bg-green-100 text-green-600'
                                                : 'bg-yellow-100 text-yellow-600'
                                                }`}>
                                                {order.status === 'PENDING' ? 'In preparazione' : 'Pronto'}
                                            </span>
                                        </div>

                                        {/* Pickup Time */}
                                        {order.pickupTime && (
                                            <div className={`flex items-center gap-1.5 md:gap-2 px-2 md:px-3 py-1.5 md:py-2 rounded-lg md:rounded-xl mb-2 md:mb-3 ${timeRemaining?.isUrgent
                                                ? 'bg-red-50 text-red-600'
                                                : 'bg-orange-50 text-orange-600'
                                                }`}>
                                                <i className="fa-solid fa-clock text-[10px] md:text-xs"></i>
                                                <span className="text-[10px] md:text-xs font-bold">Ritiro: {formatTime(order.pickupTime)}</span>
                                                {timeRemaining && (
                                                    <span className={`ml-auto text-xs font-black px-2 py-0.5 rounded-lg ${timeRemaining.isUrgent
                                                        ? 'bg-red-100 animate-pulse'
                                                        : 'bg-orange-100'
                                                        }`}>
                                                        {timeRemaining.isPast ? '⏰ ' : ''}{timeRemaining.text}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Items */}
                                    <div className="border-t border-b border-gray-50 px-3 md:px-5 py-2 md:py-4 space-y-1.5 md:space-y-2 bg-gray-50/50">
                                        {order.items.map((item, i) => (
                                            <div key={i} className="flex justify-between items-center text-xs md:text-sm">
                                                <span className="font-bold text-gray-700">
                                                    <span className="text-gray-400 mr-1">{item.quantity}x</span>
                                                    {item.product?.name || 'Prodotto'}
                                                    {item.variationName && (
                                                        <span className="text-gray-400 text-xs ml-1">({item.variationName})</span>
                                                    )}
                                                </span>
                                                <span className={`w-5 h-5 rounded-full flex items-center justify-center ${item.isReadyToServe
                                                    ? 'bg-green-100 text-green-600'
                                                    : 'bg-gray-100 text-gray-400'
                                                    }`}>
                                                    <i className={`fa-solid ${item.isReadyToServe ? 'fa-check' : 'fa-clock'} text-[10px]`}></i>
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Footer */}
                                    <div className="p-3 md:p-4 pt-2 md:pt-3 flex justify-between items-center bg-white border-t border-gray-100">
                                        <span className="text-base md:text-lg font-black text-gray-900">
                                            €{order.total.toFixed(2)}
                                        </span>

                                        <div className="flex gap-2">
                                            {order.status === 'PENDING' && (
                                                <button
                                                    onClick={() => handleStatusChange(order.id, 'READY')}
                                                    className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-colors shadow-lg shadow-blue-100 active:scale-95"
                                                >
                                                    <i className="fa-solid fa-check mr-2"></i>
                                                    Pronto
                                                </button>
                                            )}
                                            {order.status === 'READY' && (
                                                <button
                                                    onClick={() => handleStatusChange(order.id, 'COMPLETED')}
                                                    className="px-5 py-2.5 bg-green-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-green-700 transition-colors shadow-lg shadow-green-100 active:scale-95"
                                                >
                                                    <i className="fa-solid fa-hand-holding-heart mr-2"></i>
                                                    Ritirato
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}
