import React, { useState, useEffect } from 'react'
import { api } from '../../src/services/api'
import { t } from '../../src/lib/i18n'

interface Coupon {
    id: string
    code: string
    description?: string
    discountType: 'PERCENTAGE' | 'FIXED'
    discountValue: number
    minOrder: number
    maxUses?: number
    usedCount: number
    validFrom: string
    validUntil?: string
    isActive: boolean
    createdAt: string
}

export function CouponManager() {
    const [coupons, setCoupons] = useState<Coupon[]>([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null)

    const [form, setForm] = useState({
        code: '',
        description: '',
        discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED',
        discountValue: 10,
        minOrder: 0,
        maxUses: '',
        validUntil: '',
        isActive: true
    })

    useEffect(() => {
        fetchCoupons()
    }, [])

    const fetchCoupons = async () => {
        try {
            const data = await api.get<Coupon[]>('/coupons')
            setCoupons(data)
        } catch (err) {
            console.error('Failed to fetch coupons:', err)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async () => {
        try {
            const payload = {
                code: form.code,
                description: form.description || null,
                discountType: form.discountType,
                discountValue: form.discountValue,
                minOrder: form.minOrder,
                maxUses: form.maxUses ? parseInt(form.maxUses) : null,
                validUntil: form.validUntil || null,
                isActive: form.isActive
            }

            if (editingCoupon?.id) {
                await api.patch(`/coupons/${editingCoupon.id}`, payload)
            } else {
                await api.post('/coupons', payload)
            }

            setShowModal(false)
            resetForm()
            fetchCoupons()
        } catch (err: any) {
            alert(err.message || t('errors.saveFailed'))
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Eliminare questo coupon?')) return
        try {
            await api.delete(`/coupons/${id}`)
            fetchCoupons()
        } catch (err: any) {
            alert(err.message || 'Errore eliminazione')
        }
    }

    const handleEdit = (coupon: Coupon) => {
        setEditingCoupon(coupon)
        setForm({
            code: coupon.code,
            description: coupon.description || '',
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            minOrder: coupon.minOrder,
            maxUses: coupon.maxUses?.toString() || '',
            validUntil: coupon.validUntil ? coupon.validUntil.slice(0, 10) : '',
            isActive: coupon.isActive
        })
        setShowModal(true)
    }

    const resetForm = () => {
        setEditingCoupon(null)
        setForm({
            code: '',
            description: '',
            discountType: 'PERCENTAGE',
            discountValue: 10,
            minOrder: 0,
            maxUses: '',
            validUntil: '',
            isActive: true
        })
    }

    const formatDate = (d: string) => new Date(d).toLocaleDateString('it-IT')

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                        <i className="fa-solid fa-ticket text-xl"></i>
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-gray-900">Gestione Coupon</h3>
                        <p className="text-xs text-gray-500">{coupons.length} coupon configurati</p>
                    </div>
                </div>
                <button
                    onClick={() => { resetForm(); setShowModal(true); }}
                    className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-purple-700 transition-colors"
                >
                    <i className="fa-solid fa-plus"></i>
                    Nuovo Coupon
                </button>
            </div>

            {/* Coupons List */}
            {loading ? (
                <div className="flex justify-center py-8">
                    <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
                </div>
            ) : coupons.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                    <i className="fa-solid fa-ticket-simple text-4xl mb-3 opacity-50"></i>
                    <p className="text-sm font-bold">Nessun coupon</p>
                    <p className="text-xs mt-1">Crea il tuo primo coupon sconto</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {coupons.map(coupon => (
                        <div
                            key={coupon.id}
                            className={`bg-gray-50 rounded-2xl p-4 flex items-center justify-between ${!coupon.isActive ? 'opacity-50' : ''}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${coupon.discountType === 'PERCENTAGE' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>
                                    <span className="text-sm font-black">
                                        {coupon.discountType === 'PERCENTAGE' ? `${coupon.discountValue}%` : `€${coupon.discountValue}`}
                                    </span>
                                </div>
                                <div>
                                    <p className="font-black text-gray-900">{coupon.code}</p>
                                    <p className="text-xs text-gray-500">
                                        {coupon.description || 'Nessuna descrizione'}
                                        {coupon.minOrder > 0 && ` • Min €${coupon.minOrder}`}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="text-right text-xs text-gray-400">
                                    <p>Usato: {coupon.usedCount}{coupon.maxUses ? `/${coupon.maxUses}` : ''}</p>
                                    {coupon.validUntil && <p>Scade: {formatDate(coupon.validUntil)}</p>}
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleEdit(coupon)}
                                        className="w-8 h-8 rounded-lg bg-white text-gray-400 hover:text-blue-600 flex items-center justify-center"
                                    >
                                        <i className="fa-solid fa-pen text-xs"></i>
                                    </button>
                                    <button
                                        onClick={() => handleDelete(coupon.id)}
                                        className="w-8 h-8 rounded-lg bg-white text-gray-400 hover:text-red-600 flex items-center justify-center"
                                    >
                                        <i className="fa-solid fa-trash text-xs"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
                        <h3 className="text-xl font-black text-gray-900 mb-4">
                            {editingCoupon?.id ? 'Modifica Coupon' : 'Nuovo Coupon'}
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-gray-400 uppercase">Codice *</label>
                                <input
                                    type="text"
                                    className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 text-sm font-bold uppercase outline-none"
                                    placeholder="ES: ESTATE20"
                                    value={form.code}
                                    onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                                />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-gray-400 uppercase">Descrizione</label>
                                <input
                                    type="text"
                                    className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 text-sm outline-none"
                                    placeholder="Sconto estivo 20%"
                                    value={form.description}
                                    onChange={e => setForm({ ...form, description: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black text-gray-400 uppercase">Tipo</label>
                                    <select
                                        className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 text-sm font-bold outline-none"
                                        value={form.discountType}
                                        onChange={e => setForm({ ...form, discountType: e.target.value as any })}
                                    >
                                        <option value="PERCENTAGE">Percentuale (%)</option>
                                        <option value="FIXED">Fisso (€)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-gray-400 uppercase">Valore *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 text-sm font-bold outline-none"
                                        value={form.discountValue}
                                        onChange={e => setForm({ ...form, discountValue: parseFloat(e.target.value) || 0 })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black text-gray-400 uppercase">Ordine Min (€)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 text-sm outline-none"
                                        value={form.minOrder}
                                        onChange={e => setForm({ ...form, minOrder: parseFloat(e.target.value) || 0 })}
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-gray-400 uppercase">Max Utilizzi</label>
                                    <input
                                        type="number"
                                        className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 text-sm outline-none"
                                        placeholder="Illimitato"
                                        value={form.maxUses}
                                        onChange={e => setForm({ ...form, maxUses: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-gray-400 uppercase">Scadenza</label>
                                <input
                                    type="date"
                                    className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 text-sm outline-none"
                                    value={form.validUntil}
                                    onChange={e => setForm({ ...form, validUntil: e.target.value })}
                                />
                            </div>

                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={e => setForm({ ...form, isActive: e.target.checked })}
                                    className="w-5 h-5 rounded"
                                />
                                <span className="text-sm font-bold text-gray-700">Coupon Attivo</span>
                            </label>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setShowModal(false)}
                                className="flex-1 py-3 bg-gray-100 rounded-xl font-bold"
                            >
                                Annulla
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={!form.code || !form.discountValue}
                                className="flex-1 py-3 bg-purple-600 text-white rounded-xl font-bold disabled:opacity-50"
                            >
                                {editingCoupon?.id ? 'Salva' : 'Crea Coupon'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
