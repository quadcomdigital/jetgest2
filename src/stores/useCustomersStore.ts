import { create } from 'zustand'
import { api } from '../services/api'

interface Customer {
    id: string
    name: string
    phone?: string
    email?: string
    address?: string
    notes?: string
    totalSpent: number
    lastVisit?: string
}

interface CustomersState {
    customers: Customer[]
    isLoading: boolean
    fetchCustomers: (search?: string) => Promise<void>
    addCustomer: (data: Omit<Customer, 'id' | 'totalSpent'>) => Promise<Customer>
    updateCustomer: (id: string, data: Partial<Customer>) => Promise<void>
    deleteCustomer: (id: string) => Promise<void>
}

export const useCustomersStore = create<CustomersState>((set, get) => ({
    customers: [],
    isLoading: false,

    fetchCustomers: async (search) => {
        set({ isLoading: true })
        const params = search ? `?search=${encodeURIComponent(search)}` : ''
        const customers = await api.get<Customer[]>(`/customers${params}`)
        set({ customers, isLoading: false })
    },

    addCustomer: async (data) => {
        const customer = await api.post<Customer>('/customers', data)
        set({ customers: [...get().customers, customer] })
        return customer
    },

    updateCustomer: async (id, data) => {
        const customer = await api.patch<Customer>(`/customers/${id}`, data)
        set({ customers: get().customers.map(c => c.id === id ? customer : c) })
    },

    deleteCustomer: async (id) => {
        await api.delete(`/customers/${id}`)
        set({ customers: get().customers.filter(c => c.id !== id) })
    }
}))
