import { create } from 'zustand'
import { api } from '../services/api'

interface CashRegister {
    id: string
    openedAt: string
    closedAt?: string
    openingAmount: number
    closingAmount?: number
    totalCash: number
    totalCard: number
    totalOrders: number
    totalRevenue: number
    expectedCash?: number
    difference?: number
    notes?: string
    openedBy?: string
    closedBy?: string
    status: 'OPEN' | 'CLOSED'
}

interface TodayStats {
    totalOrders: number
    totalRevenue: number
    cashTotal: number
    cardTotal: number
    avgTicket: number
}

interface CashRegisterState {
    currentRegister: CashRegister | null
    todayStats: TodayStats | null
    history: CashRegister[]
    isLoading: boolean
    error: string | null

    fetchCurrent: () => Promise<void>
    fetchTodayStats: () => Promise<void>
    fetchHistory: () => Promise<void>
    openRegister: (openingAmount: number, openedBy?: string) => Promise<CashRegister>
    closeRegister: (closingAmount: number, notes?: string, closedBy?: string) => Promise<CashRegister>
    getReport: (id: string) => Promise<any>
}

export const useCashRegisterStore = create<CashRegisterState>((set, get) => ({
    currentRegister: null,
    todayStats: null,
    history: [],
    isLoading: false,
    error: null,

    fetchCurrent: async () => {
        set({ isLoading: true, error: null })
        try {
            const data = await api.get<CashRegister | null>('/cash-register/current')
            set({ currentRegister: data, isLoading: false })
        } catch (err: any) {
            set({ error: err.message, isLoading: false })
        }
    },

    fetchTodayStats: async () => {
        try {
            const data = await api.get<TodayStats>('/cash-register/today-stats')
            set({ todayStats: data })
        } catch (err: any) {
            console.error('Failed to fetch today stats:', err)
        }
    },

    fetchHistory: async () => {
        set({ isLoading: true })
        try {
            const data = await api.get<CashRegister[]>('/cash-register/history')
            set({ history: data, isLoading: false })
        } catch (err: any) {
            set({ error: err.message, isLoading: false })
        }
    },

    openRegister: async (openingAmount: number, openedBy?: string) => {
        set({ isLoading: true, error: null })
        try {
            const data = await api.post<CashRegister>('/cash-register/open', { openingAmount, openedBy })
            set({ currentRegister: data, isLoading: false })
            return data
        } catch (err: any) {
            set({ error: err.message, isLoading: false })
            throw err
        }
    },

    closeRegister: async (closingAmount: number, notes?: string, closedBy?: string) => {
        set({ isLoading: true, error: null })
        try {
            const data = await api.post<CashRegister>('/cash-register/close', { closingAmount, notes, closedBy })
            set({ currentRegister: null, isLoading: false })
            // Refresh history
            get().fetchHistory()
            return data
        } catch (err: any) {
            set({ error: err.message, isLoading: false })
            throw err
        }
    },

    getReport: async (id: string) => {
        try {
            const data = await api.get<any>(`/cash-register/report/${id}`)
            return data
        } catch (err: any) {
            console.error('Failed to get report:', err)
            throw err
        }
    }
}))
