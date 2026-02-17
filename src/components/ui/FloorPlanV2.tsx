import React, { useState } from 'react'
import { Table, TableStatus, Order } from '../../../types'
import { TableCardSkeleton } from './Skeleton'
import { EmptyState } from './EmptyState'
import { hapticPress, hapticSuccess } from '../../utils/haptic'

interface FloorPlanV2Props {
    tables: Table[]
    orders: Order[]
    onTableSelect: (tableId: string, tableNumber: number) => void
    onTableStatusChange?: (tableId: string, status: TableStatus) => void
    isLoading?: boolean
}

export function FloorPlanV2({
    tables,
    orders,
    onTableSelect,
    onTableStatusChange,
    isLoading = false
}: FloorPlanV2Props) {
    const [longPressTable, setLongPressTable] = useState<Table | null>(null)
    const [pressTimer, setPressTimer] = useState<NodeJS.Timeout | null>(null)

    const getTableStatus = (tableId: string): TableStatus | 'AWAITING_PAYMENT' => {
        const activeOrder = orders.find(o => o.tableId === tableId && o.status !== 'COMPLETED')
        if (activeOrder?.status === 'AWAITING_PAYMENT') return 'AWAITING_PAYMENT'
        return activeOrder ? 'OCCUPATO' : 'LIBERO'
    }

    const getTableOrder = (tableId: string): Order | undefined => {
        return orders.find(o => o.tableId === tableId && o.status !== 'COMPLETED')
    }

    const getTimeSince = (date: Date): string => {
        const now = new Date()
        const diff = Math.floor((now.getTime() - new Date(date).getTime()) / 60000)
        if (diff < 60) return `${diff}min`
        return `${Math.floor(diff / 60)}h ${diff % 60}min`
    }

    const handleTouchStart = (table: Table) => {
        const timer = setTimeout(() => {
            hapticPress()
            setLongPressTable(table)
        }, 500)
        setPressTimer(timer)
    }

    const handleTouchEnd = () => {
        if (pressTimer) {
            clearTimeout(pressTimer)
            setPressTimer(null)
        }
    }

    const handleTableClick = (table: Table) => {
        if (longPressTable) return // Ignore if context menu is open
        hapticPress()
        onTableSelect(table.id, table.number)
    }

    const handleStatusChange = (tableId: string, status: TableStatus) => {
        hapticSuccess()
        onTableStatusChange?.(tableId, status)
        setLongPressTable(null)
    }

    const statusColors = {
        LIBERO: {
            bg: 'bg-gradient-to-br from-emerald-400 to-emerald-600',
            border: 'border-emerald-600',
            text: 'text-white'
        },
        OCCUPATO: {
            bg: 'bg-gradient-to-br from-rose-400 to-rose-600',
            border: 'border-rose-600',
            text: 'text-white'
        },
        RISERVATO: {
            bg: 'bg-gradient-to-br from-amber-400 to-amber-600',
            border: 'border-amber-600',
            text: 'text-white'
        },
        AWAITING_PAYMENT: {
            bg: 'bg-gradient-to-br from-orange-400 to-orange-600',
            border: 'border-orange-600',
            text: 'text-white'
        }
    }

    return (
        <div className="flex-1 flex flex-col overflow-hidden p-2 md:p-6 bg-gray-50">
            {/* Header */}
            <header className="flex items-center justify-between mb-2 md:mb-6 shrink-0">
                <div>
                    <h1 className="text-lg md:text-3xl font-black text-gray-900"><span className="hidden md:inline">🪑 </span>Sala</h1>
                    <p className="text-[10px] md:text-sm text-gray-500">
                        {tables.filter(t => getTableStatus(t.id) === 'LIBERO').length} liberi • {tables.filter(t => getTableStatus(t.id) === 'OCCUPATO').length} occupati
                    </p>
                </div>

                {/* Legend - icons only on mobile */}
                <div className="flex gap-1.5 md:gap-3">
                    <div className="flex items-center gap-1 md:gap-1.5">
                        <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-emerald-500"></div>
                        <span className="hidden md:inline text-xs font-medium text-gray-500">Libero</span>
                    </div>
                    <div className="flex items-center gap-1 md:gap-1.5">
                        <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-rose-500"></div>
                        <span className="hidden md:inline text-xs font-medium text-gray-500">Occupato</span>
                    </div>
                    <div className="flex items-center gap-1 md:gap-1.5">
                        <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-orange-500"></div>
                        <span className="hidden md:inline text-xs font-medium text-gray-500">Attesa Incasso</span>
                    </div>
                </div>
            </header>

            {/* Table Grid */}
            <div className="flex-1 overflow-y-auto pb-20 md:pb-4">
                {isLoading ? (
                    <div className="grid grid-cols-4 md:grid-cols-3 lg:grid-cols-4 gap-1.5 md:gap-4">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <TableCardSkeleton key={i} />
                        ))}
                    </div>
                ) : tables.length === 0 ? (
                    <EmptyState
                        icon="fa-chair"
                        title="Nessun tavolo"
                        description="Configura i tavoli nelle impostazioni"
                    />
                ) : (
                    <div className="grid grid-cols-4 md:grid-cols-3 lg:grid-cols-4 gap-1.5 md:gap-4">
                        {tables.map(table => {
                            const status = getTableStatus(table.id)
                            const order = getTableOrder(table.id)
                            const colors = (statusColors as any)[status] || statusColors.LIBERO

                            return (
                                <button
                                    key={table.id}
                                    onClick={() => handleTableClick(table)}
                                    onTouchStart={() => handleTouchStart(table)}
                                    onTouchEnd={handleTouchEnd}
                                    onMouseDown={() => handleTouchStart(table)}
                                    onMouseUp={handleTouchEnd}
                                    onMouseLeave={handleTouchEnd}
                                    className={`relative p-2 md:p-6 rounded-2xl md:rounded-3xl shadow-xl border transition-all duration-300 ease-out active:scale-95 hover:scale-105 hover:shadow-2xl flex flex-col items-center justify-center h-20 md:min-h-[160px] backdrop-blur-sm ${colors.bg} ${colors.border} ${colors.text}`}
                                >
                                    {/* Table Number */}
                                    <span className="text-xl md:text-5xl font-black mb-0 md:mb-2">
                                        {table.number}
                                    </span>

                                    {/* Capacity */}
                                    <div className="flex items-center gap-0.5 md:gap-1 opacity-70 md:opacity-80 mb-0 md:mb-2">
                                        <i className="fa-solid fa-users text-[7px] md:text-xs"></i>
                                        <span className="text-[8px] md:text-xs font-bold">{table.capacity}</span>
                                    </div>

                                    {/* Order Info (if occupied) */}
                                    {order && (
                                        <div className="absolute bottom-1 left-1 right-1 md:relative md:mt-auto md:space-y-1 md:w-full">
                                            {/* Total */}
                                            <div className="bg-white/30 md:bg-white/20 backdrop-blur-sm px-1 md:px-3 py-0.5 md:py-1 rounded-md md:rounded-full text-center">
                                                <span className="text-[7px] md:text-sm font-black">€{order.total.toFixed(2)}</span>
                                            </div>

                                            {/* Time - hidden on mobile */}
                                            <div className="hidden md:flex items-center justify-center gap-1 text-xs opacity-80">
                                                <i className="fa-regular fa-clock"></i>
                                                <span className="font-bold">{getTimeSince(order.createdAt)}</span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Status Badge */}
                                    {status === 'LIBERO' && (
                                        <div className="absolute top-1 right-1 md:top-3 md:right-3">
                                            <i className="fa-solid fa-circle-check text-white/50 text-xs md:text-base"></i>
                                        </div>
                                    )}
                                    {status === 'AWAITING_PAYMENT' && (
                                        <div className="absolute top-1 right-1 md:top-3 md:right-3 animate-pulse">
                                            <i className="fa-solid fa-clock-rotate-left text-white/80 text-sm md:text-xl"></i>
                                        </div>
                                    )}
                                </button>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Long Press Context Menu */}
            {longPressTable && (
                <div
                    className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/40 backdrop-blur-sm"
                    onClick={() => setLongPressTable(null)}
                >
                    <div
                        className="bg-white w-full max-w-sm rounded-t-3xl lg:rounded-3xl p-6 shadow-2xl animate-slide-up"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
                                <span className="text-2xl font-black text-gray-800">{longPressTable.number}</span>
                            </div>
                            <h3 className="text-lg font-black text-gray-900">Tavolo {longPressTable.number}</h3>
                            <p className="text-sm text-gray-500">{longPressTable.capacity} posti</p>
                        </div>

                        <div className="space-y-2">
                            <button
                                onClick={() => {
                                    handleTableClick(longPressTable)
                                    setLongPressTable(null)
                                }}
                                className="w-full p-4 rounded-2xl bg-blue-50 text-blue-600 font-bold flex items-center gap-3 active:scale-[0.98]"
                            >
                                <i className="fa-solid fa-receipt"></i>
                                <span>Vai all'ordine</span>
                            </button>

                            {getTableStatus(longPressTable.id) === 'OCCUPATO' ? (
                                <button
                                    onClick={() => handleStatusChange(longPressTable.id, 'LIBERO')}
                                    className="w-full p-4 rounded-2xl bg-emerald-50 text-emerald-600 font-bold flex items-center gap-3 active:scale-[0.98]"
                                >
                                    <i className="fa-solid fa-check"></i>
                                    <span>Libera tavolo</span>
                                </button>
                            ) : (
                                <button
                                    onClick={() => handleStatusChange(longPressTable.id, 'RISERVATO')}
                                    className="w-full p-4 rounded-2xl bg-amber-50 text-amber-600 font-bold flex items-center gap-3 active:scale-[0.98]"
                                >
                                    <i className="fa-regular fa-calendar"></i>
                                    <span>Riserva tavolo</span>
                                </button>
                            )}
                        </div>

                        <button
                            onClick={() => setLongPressTable(null)}
                            className="w-full mt-4 py-3 text-gray-400 font-bold text-sm"
                        >
                            Annulla
                        </button>
                    </div>
                </div>
            )}

            <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up {
          animation: slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
        </div>
    )
}

export default FloorPlanV2
