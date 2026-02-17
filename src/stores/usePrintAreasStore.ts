import { create } from 'zustand'
import { api } from '../services/api'
import { PrintArea } from '../../types'

interface PrintAreasState {
    printAreas: PrintArea[]
    isLoading: boolean
    error: string | null
    fetchPrintAreas: () => Promise<void>
    createPrintArea: (data: Omit<PrintArea, 'id' | '_count'>) => Promise<PrintArea>
    updatePrintArea: (id: string, data: Partial<PrintArea>) => Promise<void>
    deletePrintArea: (id: string) => Promise<void>
    reorderPrintAreas: (order: string[]) => Promise<void>
    healthStatus: Record<string, 'ONLINE' | 'OFFLINE'>
    fetchHealth: () => Promise<void>
}

export const usePrintAreasStore = create<PrintAreasState>((set, get) => ({
    printAreas: [],
    isLoading: false,
    error: null,
    healthStatus: {},

    fetchPrintAreas: async () => {
        set({ isLoading: true, error: null })
        try {
            const printAreas = await api.get<PrintArea[]>('/print-areas')
            set({ printAreas, isLoading: false })
        } catch (e: unknown) {
            set({ error: e instanceof Error ? e.message : 'Error', isLoading: false })
        }
    },

    createPrintArea: async (data) => {
        const printArea = await api.post<PrintArea>('/print-areas', data)
        set({ printAreas: [...get().printAreas, printArea] })
        return printArea
    },

    updatePrintArea: async (id, data) => {
        const printArea = await api.patch<PrintArea>(`/print-areas/${id}`, data)
        set({ printAreas: get().printAreas.map(p => p.id === id ? printArea : p) })
    },

    deletePrintArea: async (id) => {
        await api.delete(`/print-areas/${id}`)
        set({ printAreas: get().printAreas.filter(p => p.id !== id) })
    },

    reorderPrintAreas: async (order) => {
        await api.post('/print-areas/reorder', { order })
        // Refetch to get updated order
        await get().fetchPrintAreas()
    },

    fetchHealth: async () => {
        try {
            const healthStatus = await api.get<Record<string, 'ONLINE' | 'OFFLINE'>>('/print-areas/health')
            set({ healthStatus })
        } catch (e: unknown) {
            console.error('Failed to fetch printer health', e)
        }
    }
}))
