import { create } from 'zustand'
import { api } from '../services/api'

interface Table {
    id: string
    number: number
    status: 'LIBERO' | 'OCCUPATO' | 'CONTO' | 'PULIRE'
    capacity: number
    x: number
    y: number
}

interface TablesState {
    tables: Table[]
    isLoading: boolean
    error: string | null
    fetchTables: () => Promise<void>
    updateTableStatus: (id: string, status: Table['status']) => Promise<void>
    updateTablePosition: (id: string, x: number, y: number) => Promise<void>
}

export const useTablesStore = create<TablesState>((set, get) => ({
    tables: [],
    isLoading: false,
    error: null,



    fetchTables: async () => {
        set({ isLoading: true, error: null })
        try {
            const tables = await api.get<Table[]>('/tables')
            set({ tables, isLoading: false })
        } catch (e: any) {
            console.error('Failed to fetch tables:', e)
            set({ error: e.message, isLoading: false })
        }
    },

    updateTableStatus: async (id, status) => {
        const table = await api.patch<Table>(`/tables/${id}`, { status })
        set({ tables: get().tables.map(t => t.id === id ? table : t) })
    },

    updateTablePosition: async (id, x, y) => {
        const table = await api.patch<Table>(`/tables/${id}`, { x, y })
        set({ tables: get().tables.map(t => t.id === id ? table : t) })
    }
}))
