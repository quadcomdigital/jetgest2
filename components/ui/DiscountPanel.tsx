import React, { useState } from 'react'
import { api } from '../../src/services/api'

type DiscountType = 'PERCENTAGE' | 'FIXED' | 'COUPON' | null

interface DiscountState {
    type: DiscountType
    value: number
    amount: number
    couponCode?: string
}

interface DiscountPanelProps {
    subtotal: number
    onDiscountChange: (discount: DiscountState) => void
}

export function DiscountPanel({ subtotal, onDiscountChange }: DiscountPanelProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [couponCode, setCouponCode] = useState('')
    const [couponLoading, setCouponLoading] = useState(false)
    const [couponError, setCouponError] = useState('')
    const [appliedCoupon, setAppliedCoupon] = useState<any>(null)
    const [manualType, setManualType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE')
    const [manualValue, setManualValue] = useState('')

    const validateCoupon = async () => {
        if (!couponCode.trim()) return

        setCouponLoading(true)
        setCouponError('')

        try {
            const result = await api.post<any>('/coupons/validate', {
                code: couponCode.toUpperCase(),
                orderTotal: subtotal
            })

            if (result.valid) {
                setAppliedCoupon(result.coupon)
                onDiscountChange({
                    type: 'COUPON',
                    value: result.coupon.discountValue,
                    amount: result.discountAmount,
                    couponCode: result.coupon.code
                })
                setCouponCode('')
            } else {
                setCouponError(result.error)
            }
        } catch (err: any) {
            setCouponError(err.message || 'Errore validazione')
        } finally {
            setCouponLoading(false)
        }
    }

    const applyManualDiscount = () => {
        const value = parseFloat(manualValue)
        if (isNaN(value) || value <= 0) return

        let amount = 0
        if (manualType === 'PERCENTAGE') {
            amount = subtotal * (value / 100)
        } else {
            amount = Math.min(value, subtotal)
        }

        onDiscountChange({
            type: manualType,
            value,
            amount
        })
        setManualValue('')
        setIsOpen(false)
    }

    const clearDiscount = () => {
        setAppliedCoupon(null)
        onDiscountChange({ type: null, value: 0, amount: 0 })
    }

    return (
        <div className="mb-3">
            {/* Applied discount display */}
            {appliedCoupon && (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-3 py-2 mb-2">
                    <div className="flex items-center gap-2">
                        <i className="fa-solid fa-tag text-green-600"></i>
                        <span className="text-xs font-bold text-green-700">{appliedCoupon.code}</span>
                    </div>
                    <button onClick={clearDiscount} className="text-green-600 hover:text-red-500">
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
            )}

            {/* Toggle button */}
            {!appliedCoupon && (
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center gap-2 text-xs font-bold text-gray-400 hover:text-blue-600 transition-colors mb-2"
                >
                    <i className={`fa-solid ${isOpen ? 'fa-chevron-down' : 'fa-tag'}`}></i>
                    {isOpen ? 'Chiudi' : 'Applica Sconto / Coupon'}
                </button>
            )}

            {/* Discount panel */}
            {isOpen && !appliedCoupon && (
                <div className="bg-gray-50 rounded-xl p-3 space-y-3 animate-in slide-in-from-top-2">
                    {/* Coupon input */}
                    <div>
                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-1 block">
                            Codice Coupon
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="ES: SCONTO10"
                                className="flex-1 bg-white rounded-lg px-3 py-2 text-xs font-bold uppercase outline-none border border-gray-200 focus:border-blue-400"
                                value={couponCode}
                                onChange={(e) => setCouponCode(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && validateCoupon()}
                            />
                            <button
                                onClick={validateCoupon}
                                disabled={couponLoading || !couponCode}
                                className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold disabled:opacity-50"
                            >
                                {couponLoading ? '...' : 'OK'}
                            </button>
                        </div>
                        {couponError && (
                            <p className="text-[10px] text-red-500 mt-1">{couponError}</p>
                        )}
                    </div>

                    {/* Manual discount */}
                    <div className="border-t border-gray-200 pt-3">
                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-1 block">
                            Sconto Manuale
                        </label>
                        <div className="flex gap-2">
                            <select
                                className="bg-white rounded-lg px-2 py-2 text-xs font-bold border border-gray-200 outline-none"
                                value={manualType}
                                onChange={(e) => setManualType(e.target.value as any)}
                            >
                                <option value="PERCENTAGE">%</option>
                                <option value="FIXED">€</option>
                            </select>
                            <input
                                type="number"
                                step="0.01"
                                placeholder={manualType === 'PERCENTAGE' ? '10' : '5.00'}
                                className="flex-1 bg-white rounded-lg px-3 py-2 text-xs font-bold outline-none border border-gray-200 focus:border-blue-400"
                                value={manualValue}
                                onChange={(e) => setManualValue(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && applyManualDiscount()}
                            />
                            <button
                                onClick={applyManualDiscount}
                                disabled={!manualValue}
                                className="px-3 py-2 bg-gray-800 text-white rounded-lg text-xs font-bold disabled:opacity-50"
                            >
                                Applica
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
