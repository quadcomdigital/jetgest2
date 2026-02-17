
import { create } from 'zustand'
import { api } from '../services/api'

interface ChartDataPoint {
    label: string
    value: number
}

interface TopProduct {
    name: string
    quantity: number
}

interface DashboardStats {
    totalRevenue: number
    totalOrders: number
    averageTicket: number
    topProducts: TopProduct[]
    chartData: ChartDataPoint[]
}

interface KitchenStats {
    avgPrepTime: number
    categoryStats: {
        name: string
        avgTime: number
        count: number
    }[]
    hourlyPeaks: {
        hour: number
        count: number
    }[]
}

interface AnalyticsState {
    stats: DashboardStats | null
    kitchenStats: KitchenStats | null
    isLoading: boolean
    error: string | null
    fetchStats: (period?: string) => Promise<void>
    fetchKitchenStats: () => Promise<void>
}

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
    stats: null,
    kitchenStats: null,
    isLoading: false,
    error: null,

    fetchStats: async (period = 'today') => {
        set({ isLoading: true, error: null })
        try {
            const stats = await api.get<DashboardStats>(`/analytics/dashboard?period=${period}`)
            set({ stats, isLoading: false })
        } catch (e: any) {
            set({ error: e.message || 'Error fetching stats', isLoading: false })
        }
    },

    fetchKitchenStats: async () => {
        set({ isLoading: true, error: null })
        try {
            const kitchenStats = await api.get<KitchenStats>('/analytics/kitchen-stats')
            set({ kitchenStats, isLoading: false })
        } catch (e: any) {
            set({ error: e.message || 'Error fetching kitchen stats', isLoading: false })
        }
    }
}))
