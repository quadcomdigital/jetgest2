import React, { useState, useEffect } from 'react'
import { CartItem, Customer, CourseType, OrderDetails } from '../../../types'
import { SwipeableItem } from './SwipeableItem'
import { EmptyCart } from './EmptyState'
import { SplitPaymentModal } from './SplitPaymentModal'
import { hapticPress, hapticSuccess } from '../../utils/haptic'
import { useToastStore } from '../../stores/useToastStore'
import { useTablesStore } from '../../stores/useTablesStore'
import { useOrdersStore } from '../../stores/useOrdersStore'
import { useCustomersStore } from '../../stores/useCustomersStore'
import { log } from '../../lib/logger'
import { t } from '../../lib/i18n'

interface OrderSidebarV2Props {
    tableNumber: number | null
    onTableChange: (tableId: string | null, tableNumber: number | null) => void
    cartItems: CartItem[]
    customers: Customer[]
    currentOrderId?: string | null
    customerName?: string | null
    onRemoveItem: (cartItemId: string) => void
    onUpdateItem: (cartItemId: string, updates: Partial<CartItem>) => void
    onClear: () => void
    onClose?: () => void
    onSendToKitchen: (items: CartItem[], orderNotes: string, guests: number, customerName: string, pickupTime?: string) => void
    onCheckout: (method: 'CASH' | 'CARD', orderDetails: OrderDetails) => void
    takeawayOrdersCount?: number
    onResumeTakeaway?: () => void
}

const COURSE_ORDER: CourseType[] = ['ANTIPASTI', 'PRIMI', 'SECONDI', 'CONTORNI', 'DESSERT', 'BEVANDE', 'ALTRO']

export function OrderSidebarV2({
    tableNumber,
    onTableChange,
    cartItems,
    customers,
    currentOrderId,
    customerName: propCustomerName,
    onRemoveItem,
    onUpdateItem,
    onClear,
    onClose,
    onSendToKitchen,
    onCheckout,
    takeawayOrdersCount = 0,
    onResumeTakeaway
}: OrderSidebarV2Props) {
    const { tables } = useTablesStore()
    const { orders } = useOrdersStore()
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const [showTableModal, setShowTableModal] = useState(false)
    const [showSplitModal, setShowSplitModal] = useState(false)
    const [showCustomerModal, setShowCustomerModal] = useState(false)
    const [activeNoteItem, setActiveNoteItem] = useState<{ cartItemId: string, currentNote: string } | null>(null)
    const [orderNotes, setOrderNotes] = useState('')
    const [customerName, setCustomerName] = useState('')
    const [guests, setGuests] = useState(2)
    const [isTakeaway, setIsTakeaway] = useState(false)
    const [pickupTime, setPickupTime] = useState('')
    const [showNewCustomerForm, setShowNewCustomerForm] = useState(false)
    const [newCustomerName, setNewCustomerName] = useState('')
    const [newCustomerPhone, setNewCustomerPhone] = useState('')
    const [customerSearchQuery, setCustomerSearchQuery] = useState('')
    const { success } = useToastStore()
    const { addCustomer, fetchCustomers } = useCustomersStore()

    const generateDefaultPickupTime = () => {
        const now = new Date()
        now.setMinutes(now.getMinutes() + 30)
        return now.toISOString().slice(0, 16)
    }

    useEffect(() => {
        if (tableNumber === null) {
            setIsTakeaway(true)
            if (!pickupTime) setPickupTime(generateDefaultPickupTime())
        } else {
            setIsTakeaway(false)
            setPickupTime('')
        }
    }, [tableNumber])

    useEffect(() => {
        if (propCustomerName !== undefined) {
            setCustomerName(propCustomerName || '')
        }
    }, [propCustomerName])

    const total = cartItems.reduce((sum, item) => {
        const price = item.selectedVariation ? item.selectedVariation.price : item.price
        return sum + (price * item.quantity)
    }, 0)

    const newItemsCount = cartItems.filter(i => !i.isSentToKitchen).length
    const hasItems = cartItems.length > 0

    const handleKitchen = () => {
        hapticSuccess()
        onSendToKitchen(
            cartItems,
            orderNotes,
            guests,
            customerName || (isTakeaway ? 'Guest' : `Tavolo ${tableNumber}`),
            isTakeaway ? pickupTime : undefined
        )
    }

    const handlePay = (method: 'CASH' | 'CARD') => {
        hapticSuccess()
        onCheckout(method, {
            customerName: customerName || (isTakeaway ? 'Guest' : `Tavolo ${tableNumber}`),
            isTakeaway,
            guests,
            notes: orderNotes,
            pickupTime: isTakeaway ? pickupTime : undefined
        })
        setShowPaymentModal(false)
    }

    const activeOrder = orders.find(o => o.id === currentOrderId)
    const isAwaitingPayment = activeOrder?.status === 'AWAITING_PAYMENT'

    const handlePreconto = async () => {
        if (!currentOrderId) {
            alert('Nessun ordine attivo per stampare il preconto')
            return
        }
        try {
            hapticSuccess()
            const response = await fetch(`/api/orders/${currentOrderId}/preconto`, {
                method: 'POST'
            })
            if (!response.ok) throw new Error(t('errors.printFailed'))
            setShowPaymentModal(false)
            success('Preconto stampato. In attesa di incasso.')
            window.location.reload()
        } catch (error) {
            log.error('Error printing preconto:', error)
            alert(t('errors.printFailed'))
        }
    }

    const handleConfirmPayment = async (method: 'CASH' | 'CARD') => {
        if (!currentOrderId) return
        try {
            hapticSuccess()
            const response = await fetch(`/api/orders/${currentOrderId}/confirm-payment`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ paymentMethod: method })
            })
            if (!response.ok) throw new Error(t('errors.paymentFailed'))
            setShowPaymentModal(false)
            success(t('success.paymentConfirmed'))
            onTableChange(null, null)
            window.location.reload()
        } catch (error) {
            log.error('Error confirming payment:', error)
            alert(t('errors.paymentFailed'))
        }
    }

    const handleSplitPayment = (payments: { method: 'CASH' | 'CARD'; amount: number }[]) => {
        hapticSuccess()
        onCheckout(payments[0].method, {
            customerName: customerName || (isTakeaway ? 'Guest' : `Tavolo ${tableNumber}`),
            isTakeaway,
            guests,
            notes: `${orderNotes} [SPLIT: ${payments.map(p => `€${p.amount.toFixed(2)} ${p.method}`).join(', ')}]`
        })
        setShowSplitModal(false)
    }

    const handleDeleteItem = (cartItemId: string) => {
        hapticPress()
        onRemoveItem(cartItemId)
    }

    const groupedItems = cartItems.reduce((acc, item) => {
        const course = item.course || 'ALTRO'
        if (!acc[course]) acc[course] = []
        acc[course].push(item)
        return acc
    }, {} as Record<string, CartItem[]>)

    const availableTables = tables

    return (
        <>
            <div className="w-full h-full flex flex-col bg-white border-l border-gray-100 lg:shadow-2xl z-20 overflow-hidden">

                {/* Header */}
                <div className="p-2 md:p-3 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                        {onClose && (
                            <button
                                onClick={onClose}
                                className="lg:hidden w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 active:scale-95"
                            >
                                <i className="fa-solid fa-chevron-left text-xs"></i>
                            </button>
                        )}
                        <div>
                            <button
                                onClick={() => {
                                    if (isTakeaway) {
                                        setShowCustomerModal(true)
                                    } else if (!tableNumber) {
                                        setShowTableModal(true)
                                    }
                                }}
                                className={`text-left ${(isTakeaway || (!isTakeaway && !tableNumber)) ? 'cursor-pointer hover:opacity-70 active:scale-95 transition-all' : ''}`}
                            >
                                <h2 className="text-sm md:text-base font-black text-gray-900 flex items-center gap-1.5">
                                    {isTakeaway ? '🛍️' : '🪑'} {isTakeaway ? (customerName || 'Asporto') : (tableNumber || '?')}
                                    {isTakeaway && !customerName && (
                                        <span className="text-[9px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">Seleziona</span>
                                    )}
                                </h2>
                            </button>
                            {isTakeaway ? (
                                <p className="text-[9px] text-gray-400 truncate max-w-[100px] leading-tight">{customerName ? t('takeaway.title') : t('customers.select')}</p>
                            ) : (
                                <p className="text-[9px] text-gray-400 leading-tight">{guests} ospiti</p>
                            )}
                        </div>
                    </div>

                    {/* Switch and Resume Buttons */}
                    <div className="flex items-center gap-1.5">
                        {isTakeaway && takeawayOrdersCount > 0 && onResumeTakeaway && (
                            <button
                                onClick={onResumeTakeaway}
                                className="w-8 h-8 bg-orange-500 text-white rounded-full shadow-lg shadow-orange-200 flex items-center justify-center animate-pulse hover:bg-orange-600 transition-all active:scale-95 border border-white"
                                title={`${t('takeaway.resume')} (${takeawayOrdersCount})`}
                            >
                                <i className="fa-solid fa-clock-rotate-left text-[11px]"></i>
                            </button>
                        )}
                        <button
                            onClick={() => {
                                const newIsTakeaway = !isTakeaway
                                setIsTakeaway(newIsTakeaway)
                                if (newIsTakeaway) {
                                    setPickupTime(generateDefaultPickupTime())
                                    onTableChange('t1', 1)
                                } else {
                                    setPickupTime('')
                                    onTableChange(null, null)
                                }
                            }}
                            className={`px-2.5 py-1 rounded-full text-[9px] font-bold transition-all active:scale-95 ${isTakeaway ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}
                        >
                            {isTakeaway ? 'Sala' : 'Asp'}
                        </button>
                    </div>
                </div>

                {/* Pickup Time */}
                {isTakeaway && (
                    <div className="px-2 md:px-4 pb-2 md:pb-3 pt-1 md:pt-2">
                        <div className="bg-orange-50 p-2 md:p-3 rounded-xl md:rounded-2xl border border-orange-100">
                            <label className="text-[9px] font-bold text-orange-600 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                                <i className="fa-solid fa-clock"></i> Ritiro
                            </label>
                            <input
                                type="datetime-local"
                                className="w-full bg-white rounded-lg md:rounded-xl py-1.5 md:py-2 px-2 md:px-3 text-xs font-bold outline-none border border-orange-200 focus:border-orange-400 transition-colors"
                                value={pickupTime}
                                onChange={(e) => setPickupTime(e.target.value)}
                                min={new Date().toISOString().slice(0, 16)}
                            />
                        </div>
                    </div>
                )}

                {/* Cart Items */}
                <div className="flex-1 overflow-y-auto px-2 md:px-3 py-1 md:py-2 bg-gray-50/50">
                    {cartItems.length === 0 ? (
                        <EmptyCart
                            onResumeTakeaway={isTakeaway ? onResumeTakeaway : undefined}
                            takeawayOrdersCount={isTakeaway ? takeawayOrdersCount : 0}
                        />
                    ) : (
                        COURSE_ORDER.map(course => {
                            const items = groupedItems[course]
                            if (!items || items.length === 0) return null

                            return (
                                <div key={course} className="mb-2 md:mb-4">
                                    <div className="sticky top-0 bg-gray-50/95 backdrop-blur z-10 py-1 mb-2">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            {course}
                                        </span>
                                    </div>

                                    <div className="space-y-2">
                                        {items.map((item, index) => {
                                            const price = item.selectedVariation?.price ?? item.price
                                            const isSent = item.isSentToKitchen

                                            return (
                                                <div key={`${item.id}-${index}`} className={`bg-white rounded-xl p-2 shadow-sm ${isSent ? 'opacity-60' : ''}`}>
                                                    <div className="flex items-center gap-2">
                                                        {!isSent ? (
                                                            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
                                                                <button
                                                                    onClick={() => {
                                                                        hapticPress()
                                                                        if (item.quantity > 1) {
                                                                            onUpdateItem(item.cartItemId, { quantity: item.quantity - 1 })
                                                                        } else {
                                                                            onRemoveItem(item.cartItemId)
                                                                        }
                                                                    }}
                                                                    className="w-7 h-7 rounded-md bg-white shadow-sm flex items-center justify-center text-gray-600 active:scale-90"
                                                                >
                                                                    <i className="fa-solid fa-minus text-[10px]"></i>
                                                                </button>
                                                                <span className="w-6 text-center text-sm font-black text-gray-900">{item.quantity}</span>
                                                                <button
                                                                    onClick={() => {
                                                                        hapticPress()
                                                                        onUpdateItem(item.cartItemId, { quantity: item.quantity + 1 })
                                                                    }}
                                                                    className="w-7 h-7 rounded-md bg-white shadow-sm flex items-center justify-center text-gray-600 active:scale-90"
                                                                >
                                                                    <i className="fa-solid fa-plus text-[10px]"></i>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-1.5 bg-green-50 rounded-lg p-1 px-2 border border-green-100">
                                                                <span className="text-xs font-black text-green-700">{item.quantity}x</span>
                                                                <div className="w-5 h-5 rounded-md bg-green-500 text-white flex items-center justify-center text-[10px]">
                                                                    <i className="fa-solid fa-check"></i>
                                                                </div>
                                                            </div>
                                                        )}

                                                        <div
                                                            className="flex-1 min-w-0 cursor-pointer active:scale-95 transition-transform p-1 rounded hover:bg-gray-50"
                                                            onClick={() => setActiveNoteItem({ cartItemId: item.cartItemId, currentNote: item.notes || '' })}
                                                        >
                                                            <p className="text-sm font-bold text-gray-900 truncate flex items-center gap-1">
                                                                {item.name}
                                                                {item.selectedVariation && (
                                                                    <span className="text-blue-500">({item.selectedVariation.name})</span>
                                                                )}
                                                            </p>
                                                            {item.notes && (
                                                                <p className="text-[10px] text-amber-600 truncate bg-amber-50 inline-block px-1.5 rounded border border-amber-100">{item.notes}</p>
                                                            )}
                                                        </div>

                                                        <span className="text-sm font-black text-gray-900">
                                                            €{(price * item.quantity).toFixed(2)}
                                                        </span>
                                                        <button
                                                            onClick={() => handleDeleteItem(item.cartItemId)}
                                                            className="w-7 h-7 rounded-lg bg-red-50 text-red-500 flex items-center justify-center active:scale-90"
                                                        >
                                                            <i className="fa-solid fa-trash text-[10px]"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="bg-white border-t border-gray-100 p-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] shrink-0">
                    <div className="mb-2">
                        <input
                            type="text"
                            placeholder="Note..."
                            value={orderNotes}
                            onChange={(e) => setOrderNotes(e.target.value)}
                            className="w-full bg-gray-100 rounded-lg py-1.5 px-3 text-[11px] outline-none focus:ring-2 focus:ring-blue-200"
                        />
                    </div>

                    <div className="flex justify-between items-center mb-2">
                        <span className="text-[11px] text-gray-500">Totale</span>
                        <span className="text-lg font-black text-gray-900">€{total.toFixed(2)}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                        <button
                            disabled={!newItemsCount}
                            onClick={handleKitchen}
                            className="flex flex-col items-center justify-center bg-gray-800 disabled:opacity-40 text-white py-1.5 rounded-lg transition-all active:scale-[0.97] min-h-[44px] relative"
                        >
                            <i className="fa-solid fa-fire-burner text-base mb-0.5"></i>
                            <span className="text-[9px] font-bold uppercase tracking-wider">{t('kitchen.title')}</span>
                            {newItemsCount > 0 && (
                                <span className="absolute -top-1 -right-1 text-[8px] bg-red-500 w-3.5 h-3.5 rounded-full flex items-center justify-center font-black">{newItemsCount}</span>
                            )}
                        </button>

                        <button
                            disabled={!hasItems}
                            onClick={() => setShowSplitModal(true)}
                            className="flex flex-col items-center justify-center bg-purple-500 disabled:opacity-40 text-white py-1.5 rounded-lg transition-all active:scale-[0.97] min-h-[44px]"
                        >
                            <i className="fa-solid fa-users text-base mb-0.5"></i>
                            <span className="text-[9px] font-bold uppercase tracking-wider">Dividi</span>
                        </button>

                        <button
                            disabled={!hasItems && !isAwaitingPayment}
                            onClick={() => setShowPaymentModal(true)}
                            className={`flex flex-col items-center justify-center disabled:opacity-40 text-white py-1.5 rounded-lg shadow-lg transition-all active:scale-[0.97] min-h-[44px] ${isAwaitingPayment ? 'bg-orange-600 shadow-orange-200' : 'bg-blue-600 shadow-blue-200'
                                }`}
                        >
                            <i className={`fa-solid ${isAwaitingPayment ? 'fa-check-double' : 'fa-credit-card'} text-base mb-0.5`}></i>
                            <span className="text-[9px] font-bold uppercase tracking-wider">{isAwaitingPayment ? 'Cash' : 'Paga'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {activeNoteItem && (
                <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/30 backdrop-blur-sm" onClick={() => setActiveNoteItem(null)}>
                    <div className="bg-white rounded-t-3xl p-6 pb-safe w-full max-w-md shadow-2xl animate-slide-up" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-black mb-4">Note Prodotto</h3>
                        <textarea
                            autoFocus
                            rows={3}
                            className="w-full bg-gray-100 rounded-xl p-4 text-sm mb-4 outline-none resize-none"
                            value={activeNoteItem.currentNote}
                            onChange={(e) => setActiveNoteItem({ ...activeNoteItem, currentNote: e.target.value })}
                            placeholder="Senza cipolla, ben cotto..."
                        />
                        <div className="flex gap-3">
                            <button onClick={() => setActiveNoteItem(null)} className="flex-1 py-3 rounded-xl bg-gray-100 text-sm font-bold">{t('buttons.cancel')}</button>
                            <button onClick={() => {
                                onUpdateItem(activeNoteItem.cartItemId, { notes: activeNoteItem.currentNote })
                                setActiveNoteItem(null)
                                success(t('success.noteSaved'))
                            }} className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold">Salva</button>
                        </div>
                    </div>
                </div>
            )}

            {showCustomerModal && (
                <div className="fixed inset-0 z-[200] flex items-end lg:items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-2xl max-h-[85vh] lg:max-h-[80vh] rounded-t-3xl lg:rounded-3xl flex flex-col shadow-2xl animate-slide-up">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-xl font-black text-gray-900">Seleziona Cliente</h3>
                            <button onClick={() => setShowCustomerModal(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>

                        {!showNewCustomerForm && (
                            <div className="px-6 pt-4 pb-2">
                                <div className="relative">
                                    <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                                    <input
                                        type="text"
                                        placeholder="Cerca cliente..."
                                        className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-gray-100 font-bold text-gray-900 outline-none focus:border-orange-400 transition-colors"
                                        value={customerSearchQuery}
                                        onChange={(e) => setCustomerSearchQuery(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto p-6">
                            {showNewCustomerForm ? (
                                <div className="space-y-4">
                                    <div className="bg-orange-50 p-4 rounded-2xl border border-orange-200">
                                        <h4 className="font-black text-gray-900 mb-4 flex items-center gap-2">Nuovo Cliente</h4>
                                        <div className="space-y-3">
                                            <input type="text" placeholder="Nome..." className="w-full p-3 rounded-xl border border-gray-200" value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} autoFocus />
                                            <input type="tel" placeholder="Telefono..." className="w-full p-3 rounded-xl border border-gray-200" value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} />
                                        </div>
                                        <div className="flex gap-2 mt-4">
                                            <button onClick={() => setShowNewCustomerForm(false)} className="flex-1 py-3 bg-white border border-gray-200 rounded-xl">{t('buttons.cancel')}</button>
                                            <button onClick={async () => {
                                                if (!newCustomerName.trim()) return
                                                await addCustomer({ name: newCustomerName, phone: newCustomerPhone })
                                                await fetchCustomers()
                                                setCustomerName(newCustomerName)
                                                setShowNewCustomerForm(false)
                                                setShowCustomerModal(false)
                                            }} className="flex-1 py-3 bg-orange-600 text-white rounded-xl">{t('buttons.save')}</button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-3 mb-2">
                                        <button
                                            onClick={() => { setCustomerName('Guest'); setShowCustomerModal(false); }}
                                            className="p-4 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center gap-1 hover:bg-gray-50 transition-all font-bold text-gray-700"
                                        >
                                            <i className="fa-solid fa-user-tag text-lg text-gray-400"></i> Guest
                                        </button>
                                        <button
                                            onClick={() => setShowNewCustomerForm(true)}
                                            className="p-4 border-2 border-dashed border-orange-200 rounded-2xl flex flex-col items-center gap-1 hover:bg-orange-50 transition-all font-bold text-orange-600"
                                        >
                                            <i className="fa-solid fa-user-plus text-lg"></i> Nuovo
                                        </button>
                                    </div>

                                    <div className="space-y-2">
                                        {customers.filter(c =>
                                            c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
                                            (c.phone && c.phone.includes(customerSearchQuery))
                                        ).map(c => (
                                            <button key={c.id} onClick={() => { setCustomerName(c.name); setShowCustomerModal(false); }} className="w-full p-4 border border-gray-100 rounded-2xl flex justify-between items-center hover:bg-gray-50 transition-all">
                                                <div className="text-left font-bold">{c.name}</div>
                                                <i className="fa-solid fa-chevron-right text-gray-300"></i>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Table Selection Modal */}
            {showTableModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl animate-scale-up">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-xl font-black text-gray-900">Seleziona Tavolo</h3>
                            <button onClick={() => setShowTableModal(false)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                            {tables.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => {
                                        onTableChange(t.id, t.number)
                                        setShowTableModal(false)
                                    }}
                                    className={`aspect-square border-2 rounded-xl flex flex-col items-center justify-center gap-1 active:scale-95 transition-all ${t.number === tableNumber
                                        ? 'bg-blue-100 border-blue-500'
                                        : 'bg-white border-gray-100 hover:bg-gray-50'
                                        }`}
                                >
                                    <span className="text-2xl font-black text-gray-900">{t.number}</span>
                                    <span className="text-[10px] font-bold text-gray-500">{t.capacity} posti</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {showPaymentModal && (
                <div className="fixed inset-0 z-[100] flex items-end lg:items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-md rounded-t-[32px] lg:rounded-[32px] shadow-2xl overflow-hidden">
                        <div className="p-8 text-center">
                            <h3 className="text-xl font-black text-gray-900 mb-2">Chiudi Conto</h3>
                            <p className="text-gray-500 mb-6 font-bold text-lg">€{total.toFixed(2)}</p>
                            <div className="grid grid-cols-2 gap-3 mb-6">
                                <button onClick={() => handlePay('CASH')} className="flex flex-col items-center justify-center p-6 bg-green-50 text-green-600 rounded-2xl font-bold">Contanti</button>
                                <button onClick={() => handlePay('CARD')} className="flex flex-col items-center justify-center p-6 bg-blue-50 text-blue-600 rounded-2xl font-bold">{t('payments.card')}</button>
                            </div>
                            {isAwaitingPayment && (
                                <button onClick={() => handleConfirmPayment('CASH')} className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold mb-3">{t('payments.confirm')}</button>
                            )}
                            <button onClick={() => setShowPaymentModal(false)} className="text-gray-400 font-bold hover:text-gray-600">{t('buttons.back')}</button>
                        </div>
                    </div>
                </div>
            )}

            <SplitPaymentModal
                total={total}
                isOpen={showSplitModal}
                onClose={() => setShowSplitModal(false)}
                onPayment={handleSplitPayment}
                cartItems={cartItems}
                onPartialCheckout={(selectedItems, method) => {
                    hapticSuccess()
                    onCheckout(method, {
                        customerName: customerName || (isTakeaway ? 'Guest' : `Tavolo ${tableNumber}`),
                        isTakeaway,
                        guests,
                        notes: `${orderNotes} [PARZIALE]`,
                        selectedItems
                    })
                    setShowSplitModal(false)
                }}
            />

            <style>{`
                @keyframes slide-up {
                    from { transform: translateY(100%); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .animate-slide-up {
                    animation: slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }
            `}</style>
        </>
    )
}

export default OrderSidebarV2
