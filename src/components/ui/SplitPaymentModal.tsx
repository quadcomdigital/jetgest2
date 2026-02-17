import React, { useState } from 'react'
import { hapticPress, hapticSuccess } from '../../utils/haptic'
import { t } from '../../lib/i18n'

interface CartItemType {
    id: string
    cartItemId?: string // Unique ID for each cart entry (for split checkout)
    name: string
    price: number
    quantity: number
    selectedVariation?: { name: string; price: number }
}

interface SplitPaymentModalProps {
    total: number
    isOpen: boolean
    onClose: () => void
    onPayment: (payments: { method: 'CASH' | 'CARD'; amount: number }[]) => void
    cartItems?: CartItemType[]
    onPartialCheckout?: (selectedItems: CartItemType[], method: 'CASH' | 'CARD') => void
}

export function SplitPaymentModal({
    total,
    isOpen,
    onClose,
    onPayment,
    cartItems = [],
    onPartialCheckout
}: SplitPaymentModalProps) {
    const [mode, setMode] = useState<'choose' | 'split' | 'items'>('choose')
    const [splitCount, setSplitCount] = useState(2)
    const [payments, setPayments] = useState<{ method: 'CASH' | 'CARD' | null; amount: number }[]>([])
    const [step, setStep] = useState<'count' | 'amounts' | 'methods'>('count')
    const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())

    if (!isOpen) return null

    const perPerson = total / splitCount
    const paidTotal = payments.reduce((sum, p) => sum + p.amount, 0)
    const remaining = total - paidTotal

    // Helper function to get unique key for cart item
    const getItemKey = (item: CartItemType) => item.cartItemId || `${item.id}-${item.selectedVariation?.name || ''}`

    // Calculate selected items total
    const selectedTotal = cartItems
        .filter(item => selectedItems.has(getItemKey(item)))
        .reduce((sum, item) => {
            const price = item.selectedVariation?.price ?? item.price
            return sum + price * item.quantity
        }, 0)

    const handleSplitEven = () => {
        hapticPress()
        const evenPayments = Array.from({ length: splitCount }, () => ({
            method: null as 'CASH' | 'CARD' | null,
            amount: perPerson
        }))
        setPayments(evenPayments)
        setStep('methods')
    }

    const handleAddPayment = () => {
        hapticPress()
        setPayments([...payments, { method: null, amount: 0 }])
    }

    const handleSetAmount = (index: number, amount: number) => {
        const updated = [...payments]
        updated[index].amount = amount
        setPayments(updated)
    }

    const handleSetMethod = (index: number, method: 'CASH' | 'CARD') => {
        hapticPress()
        const updated = [...payments]
        updated[index].method = method
        setPayments(updated)
    }

    const handleConfirmSplit = () => {
        hapticSuccess()
        const validPayments = payments
            .filter(p => p.method && p.amount > 0)
            .map(p => ({ method: p.method!, amount: p.amount }))
        onPayment(validPayments)
    }

    const toggleItem = (item: CartItemType) => {
        hapticPress()
        const key = getItemKey(item)
        const newSelected = new Set(selectedItems)
        if (newSelected.has(key)) {
            newSelected.delete(key)
        } else {
            newSelected.add(key)
        }
        setSelectedItems(newSelected)
    }

    const handlePartialPay = (method: 'CASH' | 'CARD') => {
        if (!onPartialCheckout) return
        hapticSuccess()
        const items = cartItems.filter(item => selectedItems.has(getItemKey(item)))
        onPartialCheckout(items, method)
    }

    const allMethodsSelected = payments.every(p => p.method !== null)
    const isAmountValid = Math.abs(paidTotal - total) < 0.01

    const resetState = () => {
        setMode('choose')
        setStep('count')
        setPayments([])
        setSelectedItems(new Set())
        setSplitCount(2)
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-end lg:items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white w-full max-w-md rounded-t-[32px] lg:rounded-[32px] shadow-2xl overflow-hidden animate-slide-up max-h-[90vh] overflow-y-auto">
                <div className="p-5 md:p-6">
                    {/* Header */}
                    <div className="text-center mb-5">
                        <h3 className="text-xl font-black text-gray-900 mb-1">
                            {mode === 'choose' ? 'Come vuoi pagare?' : mode === 'split' ? 'Dividi Conto' : 'Paga per Prodotti'}
                        </h3>
                        <p className="text-gray-500">
                            Totale: <span className="text-xl font-black text-gray-900">€{total.toFixed(2)}</span>
                        </p>
                    </div>

                    {/* Mode Selection */}
                    {mode === 'choose' && (
                        <div className="space-y-3">
                            <button
                                onClick={() => { hapticPress(); setMode('split'); }}
                                className="w-full p-4 bg-purple-50 hover:bg-purple-100 rounded-2xl flex items-center gap-4 transition-all active:scale-[0.98]"
                            >
                                <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
                                    <i className="fa-solid fa-users text-white text-lg"></i>
                                </div>
                                <div className="text-left">
                                    <p className="font-bold text-gray-900">Dividi per persone</p>
                                    <p className="text-sm text-gray-500">Dividi il conto in parti uguali o personalizzate</p>
                                </div>
                            </button>

                            {cartItems.length > 0 && (
                                <button
                                    onClick={() => { hapticPress(); setMode('items'); }}
                                    className="w-full p-4 bg-blue-50 hover:bg-blue-100 rounded-2xl flex items-center gap-4 transition-all active:scale-[0.98]"
                                >
                                    <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                                        <i className="fa-solid fa-list-check text-white text-lg"></i>
                                    </div>
                                    <div className="text-left">
                                        <p className="font-bold text-gray-900">Paga per prodotti</p>
                                        <p className="text-sm text-gray-500">Seleziona quali prodotti pagare ora</p>
                                    </div>
                                </button>
                            )}
                        </div>
                    )}

                    {/* Split by persons */}
                    {mode === 'split' && (
                        <>
                            {step === 'count' && (
                                <div className="space-y-4">
                                    <p className="text-center text-sm text-gray-600 mb-4">In quanti dividono?</p>

                                    <div className="flex items-center justify-center gap-4 mb-4">
                                        <button
                                            onClick={() => setSplitCount(Math.max(2, splitCount - 1))}
                                            className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gray-100 text-gray-600 font-black text-xl active:scale-95"
                                        >
                                            −
                                        </button>
                                        <span className="text-4xl font-black text-gray-900 w-14 text-center">{splitCount}</span>
                                        <button
                                            onClick={() => setSplitCount(splitCount + 1)}
                                            className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-gray-100 text-gray-600 font-black text-xl active:scale-95"
                                        >
                                            +
                                        </button>
                                    </div>

                                    <p className="text-center text-gray-500 text-sm mb-4">
                                        €{perPerson.toFixed(2)} a persona
                                    </p>

                                    <button
                                        onClick={handleSplitEven}
                                        className="w-full py-3 bg-purple-600 text-white rounded-2xl font-bold active:scale-[0.98]"
                                    >
                                        Dividi in parti uguali
                                    </button>
                                </div>
                            )}

                            {step === 'methods' && (
                                <div className="space-y-3">
                                    <p className="text-center text-sm text-gray-600 mb-3">{t('payment.selectMethod')}</p>

                                    {payments.map((payment, index) => (
                                        <div key={index} className="bg-gray-50 p-3 rounded-xl">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-xs font-bold text-gray-500">#{index + 1}</span>
                                                <span className="text-base font-black text-gray-900">€{payment.amount.toFixed(2)}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    onClick={() => handleSetMethod(index, 'CASH')}
                                                    className={`p-2.5 rounded-xl font-bold text-xs transition-all active:scale-95 flex items-center justify-center gap-1.5 ${payment.method === 'CASH'
                                                        ? 'bg-green-500 text-white'
                                                        : 'bg-white text-gray-600 border border-gray-200'
                                                        }`}
                                                >
                                                    <i className="fa-solid fa-money-bill-wave"></i>
                                                    Contanti
                                                </button>
                                                <button
                                                    onClick={() => handleSetMethod(index, 'CARD')}
                                                    className={`p-2.5 rounded-xl font-bold text-xs transition-all active:scale-95 flex items-center justify-center gap-1.5 ${payment.method === 'CARD'
                                                        ? 'bg-blue-500 text-white'
                                                        : 'bg-white text-gray-600 border border-gray-200'
                                                        }`}
                                                >
                                                    <i className="fa-solid fa-credit-card"></i>
                                                    Carta
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                    <button
                                        onClick={handleConfirmSplit}
                                        disabled={!allMethodsSelected}
                                        className="w-full py-3 bg-green-500 disabled:opacity-40 text-white rounded-2xl font-bold active:scale-[0.98] mt-3"
                                    >
                                        <i className="fa-solid fa-check mr-2"></i>
                                        Conferma
                                    </button>
                                </div>
                            )}
                        </>
                    )}

                    {/* Pay by items */}
                    {mode === 'items' && (
                        <div className="space-y-3">
                            <p className="text-center text-sm text-gray-600 mb-3">Seleziona i prodotti da pagare</p>

                            <div className="max-h-[300px] overflow-y-auto space-y-2 -mx-2 px-2">
                                {cartItems.map((item, index) => {
                                    const key = getItemKey(item)
                                    const isSelected = selectedItems.has(key)
                                    const price = item.selectedVariation?.price ?? item.price

                                    return (
                                        <button
                                            key={key}
                                            onClick={() => toggleItem(item)}
                                            className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all active:scale-[0.98] ${isSelected ? 'bg-blue-100 border-2 border-blue-400' : 'bg-gray-50 border-2 border-transparent'
                                                }`}
                                        >
                                            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${isSelected ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-400'
                                                }`}>
                                                {isSelected ? <i className="fa-solid fa-check text-xs"></i> : <span className="text-xs">{item.quantity}</span>}
                                            </div>
                                            <div className="flex-1 text-left">
                                                <p className="text-sm font-bold text-gray-900 truncate">
                                                    {item.quantity}x {item.name}
                                                    {item.selectedVariation && <span className="text-blue-500 ml-1">({item.selectedVariation.name})</span>}
                                                </p>
                                            </div>
                                            <span className="text-sm font-black text-gray-900">€{(price * item.quantity).toFixed(2)}</span>
                                        </button>
                                    )
                                })}
                            </div>

                            {selectedItems.size > 0 && (
                                <div className="bg-blue-50 p-3 rounded-xl text-center">
                                    <span className="text-sm text-blue-600">
                                        Selezionati: <span className="font-black">€{selectedTotal.toFixed(2)}</span>
                                    </span>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-2 mt-3">
                                <button
                                    onClick={() => handlePartialPay('CASH')}
                                    disabled={selectedItems.size === 0}
                                    className="p-3 bg-green-500 disabled:opacity-40 text-white rounded-xl font-bold text-sm active:scale-95 flex items-center justify-center gap-2"
                                >
                                    <i className="fa-solid fa-money-bill-wave"></i>
                                    Contanti
                                </button>
                                <button
                                    onClick={() => handlePartialPay('CARD')}
                                    disabled={selectedItems.size === 0}
                                    className="p-3 bg-blue-500 disabled:opacity-40 text-white rounded-xl font-bold text-sm active:scale-95 flex items-center justify-center gap-2"
                                >
                                    <i className="fa-solid fa-credit-card"></i>
                                    Carta
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Back/Cancel buttons */}
                    <button
                        onClick={() => {
                            if (mode !== 'choose') {
                                resetState()
                            } else {
                                onClose()
                            }
                        }}
                        className="w-full mt-4 py-2.5 text-gray-400 font-bold text-sm hover:text-gray-600"
                    >
                        {mode === 'choose' ? 'Annulla' : '← Indietro'}
                    </button>
                </div>
            </div>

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

export default SplitPaymentModal
