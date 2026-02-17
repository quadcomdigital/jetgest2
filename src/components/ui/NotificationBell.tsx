import React, { useEffect, useState } from 'react'
import { useNotificationsStore, Notification } from '../../stores/useNotificationsStore'

export function NotificationBell() {
    const {
        notifications,
        unreadCount,
        soundEnabled,
        connected,
        connect,
        markAsRead,
        markAllAsRead,
        toggleSound
    } = useNotificationsStore()

    const [showDropdown, setShowDropdown] = useState(false)

    useEffect(() => {
        connect()
    }, [])

    const formatTime = (ts: string) => {
        const d = new Date(ts)
        return d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
    }

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'ORDER_READY': return '🍽️'
            case 'NEW_TAKEAWAY': return '📦'
            case 'TABLE_REQUEST': return '🔔'
            case 'NEW_ORDER': return '📋'
            case 'PAYMENT_RECEIVED': return '💳'
            case 'LOW_STOCK': return '⚠️'
            default: return '🔔'
        }
    }

    return (
        <div className="relative">
            {/* Bell Button */}
            <button
                onClick={() => setShowDropdown(!showDropdown)}
                className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all ${unreadCount > 0 ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
            >
                <i className="fa-solid fa-bell text-lg"></i>
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
                {/* Connection status dot */}
                <span className={`absolute bottom-0 right-0 w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}></span>
            </button>

            {/* Dropdown */}
            {showDropdown && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowDropdown(false)}
                    ></div>

                    {/* Panel */}
                    <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-100">
                            <h3 className="font-bold text-gray-800">Notifiche</h3>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => toggleSound()}
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${soundEnabled ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-400'
                                        }`}
                                    title={soundEnabled ? 'Disattiva suoni' : 'Attiva suoni'}
                                >
                                    <i className={`fa-solid ${soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark'}`}></i>
                                </button>
                                {unreadCount > 0 && (
                                    <button
                                        onClick={() => markAllAsRead()}
                                        className="text-xs text-blue-600 font-bold hover:underline"
                                    >
                                        Leggi tutte
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Notifications List */}
                        <div className="max-h-80 overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="p-8 text-center text-gray-400">
                                    <i className="fa-solid fa-bell-slash text-3xl mb-2"></i>
                                    <p className="text-sm">Nessuna notifica</p>
                                </div>
                            ) : (
                                notifications.slice(0, 10).map((n) => (
                                    <div
                                        key={n.id}
                                        onClick={() => markAsRead(n.id)}
                                        className={`p-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-all ${!n.read ? 'bg-blue-50' : ''
                                            }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <span className="text-xl">{getTypeIcon(n.type)}</span>
                                            <div className="flex-1 min-w-0">
                                                <p className={`text-sm ${!n.read ? 'font-bold' : 'font-medium'} text-gray-800 truncate`}>
                                                    {n.title}
                                                </p>
                                                <p className="text-xs text-gray-500 truncate">{n.message}</p>
                                                <p className="text-[10px] text-gray-400 mt-1">{formatTime(n.timestamp)}</p>
                                            </div>
                                            {!n.read && (
                                                <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-2"></span>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
