import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Simple unique ID generator (crypto.randomUUID() fallback)
const generateId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36)

interface Product {
    id: string
    name: string
    price: number
    category?: string
    defaultCourse?: string
    modifiers?: string[]
}

interface Variation {
    name: string
    price: number
}

interface CartItem extends Product {
    cartItemId: string    // Unique ID for this cart entry (for split checkout)
    orderItemId?: string  // ID of the item in the database (if synced)
    quantity: number
    course: string
    selectedModifiers: string[]
    selectedVariation?: Variation
    notes?: string
    isSentToKitchen: boolean
}

interface CartState {
    items: CartItem[]
    tableId: string | null
    tableNumber: number | null
    customerName: string | null
    currentOrderId: string | null  // Active order in database for this table

    setTable: (id: string | null, number: number | null) => void
    setCustomerName: (name: string | null) => void
    setCurrentOrder: (orderId: string | null) => void  // Link cart to database order
    addItem: (product: Product, variation?: Variation) => void
    updateItem: (cartItemId: string, updates: Partial<CartItem>) => void
    removeItem: (cartItemId: string) => void
    updateQuantity: (cartItemId: string, delta: number) => void

    markAsSent: () => void
    clear: () => void
    getTotal: () => number
    getUnsent: () => CartItem[]
    loadFromOrder: (orderItems: any[], customerName?: string | null, orderId?: string | null) => void
}

export const useCartStore = create<CartState>()(
    persist(
        (set, get) => ({
            items: [],
            tableId: null,
            tableNumber: null,
            customerName: null,
            currentOrderId: null,

            setTable: (id, number) => set({ tableId: id, tableNumber: number }),
            setCustomerName: (name) => set({ customerName: name }),
            setCurrentOrder: (orderId) => set({ currentOrderId: orderId }),

            addItem: (product, variation) => {
                const course = product.defaultCourse || 'ALTRO'
                // Try to find existing unsent item to merge
                const existing = get().items.find(
                    i => i.id === product.id &&
                        i.selectedVariation?.name === variation?.name &&
                        i.course === course &&
                        !i.isSentToKitchen &&
                        (i.notes || '') === '' && // For now, only merge items with NO notes
                        JSON.stringify(i.selectedModifiers) === JSON.stringify(product.modifiers || [])
                )

                if (existing) {
                    set({
                        items: get().items.map(i =>
                            i.cartItemId === existing.cartItemId ? { ...i, quantity: i.quantity + 1 } : i
                        )
                    })
                } else {
                    set({
                        items: [...get().items, {
                            ...product,
                            cartItemId: generateId(),
                            quantity: 1,
                            course,
                            selectedModifiers: product.modifiers || [],
                            selectedVariation: variation,
                            isSentToKitchen: false
                        }]
                    })
                }
            },

            updateItem: (cartItemId, updates) => {
                set({
                    items: get().items.map(i => {
                        if (i.cartItemId !== cartItemId) return i
                        return { ...i, ...updates }
                    })
                })
            },

            removeItem: (cartItemId) => {
                set({
                    items: get().items.filter(i => i.cartItemId !== cartItemId)
                })
            },

            updateQuantity: (cartItemId, delta) => {
                const items = get().items
                const item = items.find(i => i.cartItemId === cartItemId)
                if (!item) return

                const newQty = item.quantity + delta
                if (newQty <= 0) {
                    set({ items: items.filter(i => i.cartItemId !== cartItemId) })
                } else {
                    set({
                        items: items.map(i => i.cartItemId === cartItemId ? { ...i, quantity: newQty } : i)
                    })
                }
            },

            markAsSent: () => {
                set({
                    items: get().items.map(i => ({ ...i, isSentToKitchen: true }))
                })
            },

            clear: () => set({
                items: [],
                tableId: null,
                tableNumber: null,
                customerName: null
            }),

            getTotal: () => {
                return get().items.reduce((sum, item) => {
                    const price = item.selectedVariation?.price ?? item.price
                    return sum + price * item.quantity
                }, 0)
            },

            getUnsent: () => {
                return get().items.filter(i => !i.isSentToKitchen)
            },

            loadFromOrder: (orderItems, customerName, orderId) => {
                const cartItems: CartItem[] = orderItems.map((item: any) => ({
                    id: item.productId || item.product?.id,
                    orderItemId: item.id,
                    cartItemId: generateId(),
                    name: item.product?.name || item.name || 'Prodotto',
                    price: item.product?.price || item.price || 0,
                    quantity: item.quantity,
                    course: item.course || 'ALTRO',
                    selectedModifiers: item.selectedModifiers || [],
                    selectedVariation: item.variationName ? {
                        name: item.variationName,
                        price: item.variationPrice || item.price
                    } : undefined,
                    notes: item.notes,
                    isSentToKitchen: true
                }))
                set({
                    items: cartItems,
                    customerName: customerName || null,
                    currentOrderId: orderId || null
                })
            }
        }),
        {
            name: 'jetgest-cart',
            skipHydration: true, // Optional but safer to let manual hydration happen if needed
            // Actually default is false. 
        }
    )
)
