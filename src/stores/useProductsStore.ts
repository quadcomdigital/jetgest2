import { create } from 'zustand'
import { api } from '../services/api'
import { db } from '../lib/db'

interface Product {
    id: string
    name: string
    price: number
    categoryId: string
    category?: { id: string; name: string }
    defaultCourse?: string
    unit?: string
    image?: string
    stock?: number
    isAvailable: boolean
    variations?: { id: string; name: string; price: number }[]
    bom?: { id: string; ingredientId: string; quantity: number }[]
    printAreaId?: string
    printArea?: { id: string; name: string }
}

interface ProductsState {
    products: Product[]
    isLoading: boolean
    error: string | null
    fetchProducts: () => Promise<void>
    addProduct: (data: Omit<Product, 'id'>) => Promise<Product>
    updateProduct: (id: string, data: Partial<Product>) => Promise<void>
    deleteProduct: (id: string) => Promise<void>
}

export const useProductsStore = create<ProductsState>((set, get) => ({
    products: [],
    isLoading: false,
    error: null,

    fetchProducts: async () => {
        set({ isLoading: true, error: null })
        try {
            const products = await api.get<Product[]>('/products')
            await db.products.clear()
            await db.products.bulkPut(products.map(p => ({
                id: p.id,
                name: p.name,
                price: p.price,
                categoryId: p.categoryId,
                description: '',
                isActive: p.isAvailable ?? true
            })))
            set({ products, isLoading: false })
        } catch (e: unknown) {
            const localProducts = await db.products.toArray()
            if (localProducts.length > 0) {
                console.warn('Offline: Loading products from IndexedDB')
                const mapped: Product[] = localProducts.map(lp => ({
                    ...lp,
                    isAvailable: lp.isActive,
                })) as any
                set({ products: mapped, isLoading: false })
                return
            }
            set({ error: e instanceof Error ? e.message : 'Error', isLoading: false })
        }
    },

    addProduct: async (data) => {
        const product = await api.post<Product>('/products', data)
        set({ products: [...get().products, product] })
        return product
    },

    updateProduct: async (id, data) => {
        const product = await api.patch<Product>(`/products/${id}`, data)
        set({ products: get().products.map(p => p.id === id ? product : p) })
    },

    deleteProduct: async (id) => {
        await api.delete(`/products/${id}`)
        set({ products: get().products.filter(p => p.id !== id) })
    }
}))
