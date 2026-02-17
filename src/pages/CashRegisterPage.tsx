import React, { useState, useEffect } from 'react'
import { useCashRegisterStore } from '../stores/useCashRegisterStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useToastStore } from '../stores/useToastStore'
import { useOrdersStore } from '../stores/useOrdersStore'

export default function CashRegisterPage() {
    const { currentRegister, todayStats, history, isLoading, fetchCurrent, fetchTodayStats, fetchHistory, openRegister, closeRegister, getReport } = useCashRegisterStore()
    const { user } = useAuthStore()
    const { success, error: showError } = useToastStore()

    const [showOpenModal, setShowOpenModal] = useState(false)
    const [showCloseModal, setShowCloseModal] = useState(false)
    const [showReportModal, setShowReportModal] = useState(false)
    const [selectedReport, setSelectedReport] = useState<any>(null)

    const [openingAmount, setOpeningAmount] = useState('')
    const [closingAmount, setClosingAmount] = useState('')
    const [notes, setNotes] = useState('')

    useEffect(() => {
        fetchCurrent()
        fetchTodayStats()
        fetchHistory()
    }, [])

    const handleOpen = async () => {
        try {
            await openRegister(parseFloat(openingAmount) || 0, user?.name)
            success('Cassa aperta con successo!')
            setShowOpenModal(false)
            setOpeningAmount('')
            fetchTodayStats()
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : 'Errore apertura cassa'
            showError(errorMessage)
        }
    }

    const handleClose = async () => {
        const { orders, fetchOrders } = useOrdersStore.getState()
        await fetchOrders()
        const openOrders = useOrdersStore.getState().orders.filter(o => o.status === 'PENDING' || o.status === 'READY')

        if (openOrders.length > 0) {
            if (!window.confirm(`Attenzione: ci sono ancora ${openOrders.length} ordini aperti o pronti. Sicuro di voler chiudere la cassa?`)) {
                return
            }
        }

        try {
            const closed = await closeRegister(parseFloat(closingAmount) || 0, notes, user?.name)
            success('Cassa chiusa! Report Z generato.')
            setShowCloseModal(false)
            setClosingAmount('')
            setNotes('')
            // Show report
            const report = await getReport(closed.id)
            setSelectedReport(report)
            setShowReportModal(true)
        } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : 'Errore chiusura cassa'
            showError(errorMessage)
        }
    }

    const viewReport = async (id: string) => {
        try {
            const report = await getReport(id)
            setSelectedReport(report)
            setShowReportModal(true)
        } catch (err) {
            showError('Errore caricamento report')
        }
    }

    const formatCurrency = (n: number) => `€ ${n.toFixed(2)}`
    const formatDate = (d: string) => new Date(d).toLocaleDateString('it-IT', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    })

    return (
        <div className="flex-1 overflow-y-auto p-2 md:p-6 bg-gray-50">
            <div className="max-w-6xl mx-auto">

                {/* Header */}
                <header className="mb-4 md:mb-6">
                    <h1 className="text-2xl md:text-3xl font-black text-gray-900">💰 Gestione Cassa</h1>
                    <p className="text-sm text-gray-500">Apertura, chiusura e Report Z</p>
                </header>

                {/* Current Register Status */}
                <div className={`rounded-3xl p-4 mb-4 ${currentRegister ? 'bg-green-50 border-2 border-green-200' : 'bg-gray-100 border-2 border-gray-200'}`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl ${currentRegister ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-500'}`}>
                                {currentRegister ? '✅' : '🔒'}
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-gray-900">
                                    {currentRegister ? 'Cassa Aperta' : 'Cassa Chiusa'}
                                </h2>
                                {currentRegister && (
                                    <p className="text-sm text-gray-500">
                                        Aperta da {currentRegister.openedBy || 'N/A'} alle {formatDate(currentRegister.openedAt)}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div>
                            {currentRegister ? (
                                <button
                                    onClick={() => setShowCloseModal(true)}
                                    className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl flex items-center gap-2 transition-all"
                                >
                                    <i className="fa-solid fa-lock"></i>
                                    Chiudi Cassa
                                </button>
                            ) : (
                                <button
                                    onClick={() => setShowOpenModal(true)}
                                    className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl flex items-center gap-2 transition-all"
                                >
                                    <i className="fa-solid fa-lock-open"></i>
                                    Apri Cassa
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Today Stats */}
                    {todayStats && (
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-4 mt-4">
                            <div className="bg-white rounded-xl p-2.5 text-center">
                                <p className="text-[10px] text-gray-400 font-bold uppercase">Ordini</p>
                                <p className="text-2xl font-black text-gray-900">{todayStats.totalOrders}</p>
                            </div>
                            <div className="bg-white rounded-xl p-4 text-center">
                                <p className="text-[10px] text-gray-400 font-bold uppercase">Incasso</p>
                                <p className="text-2xl font-black text-blue-600">{formatCurrency(todayStats.totalRevenue)}</p>
                            </div>
                            <div className="bg-white rounded-xl p-4 text-center">
                                <p className="text-[10px] text-gray-400 font-bold uppercase">Contanti</p>
                                <p className="text-2xl font-black text-green-600">{formatCurrency(todayStats.cashTotal)}</p>
                            </div>
                            <div className="bg-white rounded-xl p-4 text-center">
                                <p className="text-[10px] text-gray-400 font-bold uppercase">Carta</p>
                                <p className="text-2xl font-black text-purple-600">{formatCurrency(todayStats.cardTotal)}</p>
                            </div>
                            <div className="bg-white rounded-xl p-4 text-center">
                                <p className="text-[10px] text-gray-400 font-bold uppercase">Scontrino Medio</p>
                                <p className="text-2xl font-black text-gray-700">{formatCurrency(todayStats.avgTicket)}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* History */}
                <div className="bg-white rounded-3xl p-4 md:p-6 border border-gray-100">
                    <h3 className="text-lg font-black text-gray-900 mb-3">📋 Storico Chiusure</h3>

                    {history.length === 0 ? (
                        <p className="text-gray-400 text-center py-8">Nessuna chiusura registrata</p>
                    ) : (
                        <div className="space-y-3">
                            {history.map(reg => (
                                <div key={reg.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                                            <i className="fa-solid fa-receipt"></i>
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-900">{formatDate(reg.closedAt || reg.openedAt)}</p>
                                            <p className="text-xs text-gray-400">
                                                {reg.totalOrders} ordini • Chiuso da {reg.closedBy || 'N/A'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <p className="font-black text-blue-600">{formatCurrency(reg.totalRevenue)}</p>
                                            <p className={`text-xs font-bold ${(reg.difference || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                Diff: {formatCurrency(reg.difference || 0)}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => viewReport(reg.id)}
                                            className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-bold hover:bg-blue-600"
                                        >
                                            Report Z
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Open Modal */}
            {showOpenModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
                        <h3 className="text-xl font-black text-gray-900 mb-4">🔓 Apri Cassa</h3>
                        <p className="text-sm text-gray-500 mb-4">Inserisci il fondo cassa iniziale</p>

                        <div className="mb-6">
                            <label className="text-[10px] font-black text-gray-400 uppercase">Fondo Cassa (€)</label>
                            <input
                                type="number"
                                step="0.01"
                                className="w-full bg-gray-50 rounded-xl py-4 px-6 mt-2 text-2xl font-black text-center outline-none"
                                placeholder="0.00"
                                value={openingAmount}
                                onChange={(e) => setOpeningAmount(e.target.value)}
                                autoFocus
                            />
                        </div>

                        <div className="flex gap-3">
                            <button onClick={() => setShowOpenModal(false)} className="flex-1 py-3 bg-gray-100 rounded-xl font-bold">
                                Annulla
                            </button>
                            <button onClick={handleOpen} className="flex-1 py-3 bg-green-500 text-white rounded-xl font-bold">
                                Apri Cassa
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Close Modal */}
            {showCloseModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
                        <h3 className="text-xl font-black text-gray-900 mb-4">🔒 Chiudi Cassa</h3>
                        <p className="text-sm text-gray-500 mb-4">Conta il contante in cassa e inserisci il totale</p>

                        {todayStats && (
                            <div className="bg-blue-50 rounded-xl p-4 mb-4">
                                <p className="text-xs text-blue-600 font-bold">Contante atteso:</p>
                                <p className="text-xl font-black text-blue-700">
                                    {formatCurrency((currentRegister?.openingAmount || 0) + (todayStats.cashTotal || 0))}
                                </p>
                            </div>
                        )}

                        <div className="mb-4">
                            <label className="text-[10px] font-black text-gray-400 uppercase">Contante Contato (€)</label>
                            <input
                                type="number"
                                step="0.01"
                                className="w-full bg-gray-50 rounded-xl py-4 px-6 mt-2 text-2xl font-black text-center outline-none"
                                placeholder="0.00"
                                value={closingAmount}
                                onChange={(e) => setClosingAmount(e.target.value)}
                                autoFocus
                            />
                        </div>

                        <div className="mb-6">
                            <label className="text-[10px] font-black text-gray-400 uppercase">Note (opzionale)</label>
                            <textarea
                                className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-2 text-sm outline-none resize-none"
                                rows={2}
                                placeholder="Es: Differenza per resto..."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />
                        </div>

                        <div className="flex gap-3">
                            <button onClick={() => setShowCloseModal(false)} className="flex-1 py-3 bg-gray-100 rounded-xl font-bold">
                                Annulla
                            </button>
                            <button onClick={handleClose} className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold">
                                Chiudi e Genera Report Z
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Report Z Modal */}
            {showReportModal && selectedReport && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
                    <div className="bg-white rounded-3xl p-6 w-full max-w-2xl shadow-2xl my-8">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h3 className="text-xl font-black text-gray-900">📊 Report Z</h3>
                                <p className="text-sm text-gray-500">
                                    {formatDate(selectedReport.register.closedAt || selectedReport.register.openedAt)}
                                </p>
                            </div>
                            <button
                                onClick={() => setShowReportModal(false)}
                                className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center"
                            >
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>

                        <div className="space-y-6">
                            {/* Summary */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-blue-50 rounded-xl p-4 text-center">
                                    <p className="text-[10px] text-blue-500 font-bold uppercase">Totale</p>
                                    <p className="text-xl font-black text-blue-700">{formatCurrency(selectedReport.register.totalRevenue)}</p>
                                </div>
                                <div className="bg-green-50 rounded-xl p-4 text-center">
                                    <p className="text-[10px] text-green-500 font-bold uppercase">Contanti</p>
                                    <p className="text-xl font-black text-green-700">{formatCurrency(selectedReport.register.totalCash)}</p>
                                </div>
                                <div className="bg-purple-50 rounded-xl p-4 text-center">
                                    <p className="text-[10px] text-purple-500 font-bold uppercase">Carta</p>
                                    <p className="text-xl font-black text-purple-700">{formatCurrency(selectedReport.register.totalCard)}</p>
                                </div>
                                <div className={`rounded-xl p-4 text-center ${(selectedReport.register.difference || 0) >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                                    <p className={`text-[10px] font-bold uppercase ${(selectedReport.register.difference || 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>Differenza</p>
                                    <p className={`text-xl font-black ${(selectedReport.register.difference || 0) >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                                        {formatCurrency(selectedReport.register.difference || 0)}
                                    </p>
                                </div>
                            </div>

                            {/* Payment Breakdown */}
                            <div className="bg-gray-50 rounded-xl p-4">
                                <h4 className="font-bold text-gray-700 mb-3">💳 Metodi di Pagamento</h4>
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span>Contanti ({selectedReport.paymentBreakdown?.cash?.count || 0} transazioni)</span>
                                        <span className="font-bold">{formatCurrency(selectedReport.paymentBreakdown?.cash?.total || 0)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Carta ({selectedReport.paymentBreakdown?.card?.count || 0} transazioni)</span>
                                        <span className="font-bold">{formatCurrency(selectedReport.paymentBreakdown?.card?.total || 0)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Register Info */}
                            <div className="bg-gray-50 rounded-xl p-4">
                                <h4 className="font-bold text-gray-700 mb-3">📋 Dettagli Cassa</h4>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Fondo iniziale</span>
                                        <span>{formatCurrency(selectedReport.register.openingAmount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Contante atteso</span>
                                        <span>{formatCurrency(selectedReport.register.expectedCash || 0)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Contante contato</span>
                                        <span>{formatCurrency(selectedReport.register.closingAmount || 0)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Ordini totali</span>
                                        <span>{selectedReport.register.totalOrders}</span>
                                    </div>
                                </div>
                            </div>

                            {selectedReport.register.notes && (
                                <div className="bg-yellow-50 rounded-xl p-4">
                                    <h4 className="font-bold text-yellow-700 mb-2">📝 Note</h4>
                                    <p className="text-sm text-yellow-800">{selectedReport.register.notes}</p>
                                </div>
                            )}
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button onClick={() => window.print()} className="flex-1 py-3 bg-gray-100 rounded-xl font-bold flex items-center justify-center gap-2">
                                <i className="fa-solid fa-print"></i>
                                Stampa
                            </button>
                            <button onClick={() => setShowReportModal(false)} className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-bold">
                                Chiudi
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
