import { create } from 'zustand'
import { api } from '../services/api'

interface Category {
    id: string
    name: string
}

interface CategoriesState {
    categories: Category[]
    isLoading: boolean
    fetchCategories: () => Promise<void>
    addCategory: (name: string) => Promise<Category>
    updateCategory: (id: string, name: string) => Promise<void>
    deleteCategory: (id: string) => Promise<void>
}

export const useCategoriesStore = create<CategoriesState>((set, get) => ({
    categories: [],
    isLoading: false,

    fetchCategories: async () => {
        set({ isLoading: true })
        try {
            const categories = await api.get<Category[]>('/categories')
            // Cache skip for now as products are more important, but categories are small
            set({ categories, isLoading: false })
        } catch (e) {
            // No local cache for categories yet in schema, but we can add it if needed
            set({ isLoading: false })
        }
    },

    addCategory: async (name) => {
        const category = await api.post<Category>('/categories', { name })
        set({ categories: [...get().categories, category] })
        return category
    },

    updateCategory: async (id, name) => {
        const category = await api.patch<Category>(`/categories/${id}`, { name })
        set({ categories: get().categories.map(c => c.id === id ? category : c) })
    },

    deleteCategory: async (id) => {
        await api.delete(`/categories/${id}`)
        set({ categories: get().categories.filter(c => c.id !== id) })
    }
}))
