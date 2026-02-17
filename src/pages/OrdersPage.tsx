import React, { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProductsStore } from '../stores/useProductsStore'
import { useCategoriesStore } from '../stores/useCategoriesStore'
import { useTablesStore } from '../stores/useTablesStore'
import { useOrdersStore } from '../stores/useOrdersStore'
import { useCustomersStore } from '../stores/useCustomersStore'
import { useCartStore } from '../stores/useCartStore'
import { useToastStore } from '../stores/useToastStore'
import { MenuDisplayV2, OrderSidebarV2 } from '../components/ui'
import { log } from '../lib/logger'
import { Product, ProductVariation, CartItem, OrderDetails } from '../types'
import { t } from '../lib/i18n'

export default function OrdersPage() {
    const { tableId } = useParams<{ tableId?: string }>()
    const navigate = useNavigate()
    const { success, error } = useToastStore()
    const loadedOrderId = useRef<string | null>(null)

    const { products, fetchProducts, isLoading: productsLoading } = useProductsStore()
    const { categories, fetchCategories, isLoading: categoriesLoading } = useCategoriesStore()
    const { tables, fetchTables, updateTableStatus, isLoading: tablesLoading } = useTablesStore()
    const { orders, createOrder, fetchOrders, addItemsToOrder, updateOrderForCheckout } = useOrdersStore()
    const { customers, fetchCustomers } = useCustomersStore()
    const { items, addItem, removeItem, updateItem, clear, setTable, loadFromOrder, currentOrderId, setCurrentOrder } = useCartStore()

    // Combined loading state for initial page load
    const isInitialLoading = productsLoading || categoriesLoading || tablesLoading

    const [activeSection, setActiveSection] = useState('TUTTO')
    const [searchQuery, setSearchQuery] = useState('')
    const [isCartOpen, setIsCartOpen] = useState(false)
    const [showTakeawaySelector, setShowTakeawaySelector] = useState(false)

    const takeawayOrders = orders.filter(o => o.isTakeaway && o.status !== 'COMPLETED' && o.status !== 'REFUNDED')

    const table = tables.find(t => t.id === tableId)
    const tableNumber = table?.number || null

    useEffect(() => {
        fetchProducts()
        fetchCategories()
        fetchTables()
        fetchOrders()
        fetchCustomers()
    }, [fetchProducts, fetchCategories, fetchTables, fetchOrders, fetchCustomers])

    useEffect(() => {
        // Handle context switching
        const currentStoreTableId = useCartStore.getState().tableId

        // Check if we effectively changed context
        // Case 1: Switched tables (A -> B)
        // Case 2: Table -> Takeaway (A -> null)
        // Case 3: Takeaway -> Table (null -> A)

        // We compare existing store ID with current URL param ID
        // Note: undefined tableId (Takeaway) should be treated as null for comparison
        const paramTableId = tableId || null

        if (currentStoreTableId !== paramTableId) {
            // Context changed!
            // But we must distinguish between "Initial Load" and "Switch"
            // If it's a fresh load (e.g. refresh), store might be persisted. 
            // If store matches URL, we keep it. If not, we clear.

            // WE ONLY CLEAR if the store actually had a Value (or items?) 
            // actually, if I go Takeaway -> Table 1, I want to clear the Takeaway items.
            // So yes, always clear if mismatch.
            clear()
            setCurrentOrder(null) // Unlink from any previous order
        }

        if (tableId && table) {
            setTable(table.id, table.number)
        } else if (!tableId) {
            setTable(null, null)
        }
    }, [tableId, table, setTable, clear, setCurrentOrder])

    // Load existing order when opening occupied table - only if cart is empty
    useEffect(() => {
        if (tableId && orders.length > 0) {
            const existingOrder = orders.find(
                o => o.tableId === tableId && o.status === 'PENDING'
            )
            // Only load from order if cart is empty (no local items) and order has items
            if (existingOrder && existingOrder.id !== loadedOrderId.current) {
                loadedOrderId.current = existingOrder.id
                if (existingOrder.items && existingOrder.items.length > 0 && items.length === 0) {
                    loadFromOrder(existingOrder.items, existingOrder.customerName, existingOrder.id)
                }
            }
        }
    }, [tableId, orders, loadFromOrder, items.length])

    // Transform products for component
    const productsForComponent = products.map(p => ({
        ...p,
        category: p.category?.name || '',
    }))

    const categoriesForComponent = categories.map(c => c.name)

    const filteredProducts = productsForComponent.filter(p => {
        const matchesSection = activeSection === 'TUTTO' || p.category === activeSection
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase())
        return matchesSection && matchesSearch
    })

    const handleAddItem = (product: Product, variation?: ProductVariation) => {
        addItem(product, variation)
    }

    const handleRemoveItem = async (cartItemId: string) => {
        // Find the item to check if it's sent
        const itemToRemove = items.find(i => i.cartItemId === cartItemId)

        if (!itemToRemove) return

        if (itemToRemove.isSentToKitchen) {
            // It's a sent item, we must delete from backend
            if (!currentOrderId && !loadedOrderId.current) {
                log.error('Cannot remove sent item without order ID')
                return
            }

            const orderId = currentOrderId || loadedOrderId.current
            if (!orderId) return

            if (itemToRemove.orderItemId) {
                try {
                    const result = await useOrdersStore.getState().removeOrderItem(orderId, itemToRemove.orderItemId)

                    if (result.orderDeleted) {
                        // Order was deleted entirely
                        clear()
                        setCurrentOrder(null)
                        setTable(null, null)
                        success(t('orders.deleteLastItem'))
                        navigate('/tables')
                    } else {
                        // Just removed items
                        removeItem(cartItemId)
                        success(t('orders.removeItem'))
                    }
                } catch (e) {
                    log.error('Failed to delete item:', e)
                    error(t('ui.error'))
                }
            } else {
                error(t('sync.failed'))
            }
        } else {
            // Local item, just remove
            removeItem(cartItemId)
        }
    }

    const handleUpdateItem = (cartItemId: string, updates: Partial<CartItem>) => {
        updateItem(cartItemId, updates)
    }

    const handleSendToKitchen = async (cartItems: CartItem[], notes: string, guests: number, customerName: string, pickupTime?: string) => {
        try {
            // Get unsent items only
            const unsentItems = cartItems.filter(item => !item.isSentToKitchen)
            if (unsentItems.length === 0) {
                success(t('orders.noOrders'))
                return
            }

            const itemsData = unsentItems.map(i => ({
                productId: i.id,
                quantity: i.quantity,
                course: i.course,
                selectedModifiers: i.selectedModifiers,
                variationName: i.selectedVariation?.name,
                variationPrice: i.selectedVariation?.price,
                price: i.price,
                notes: i.notes,
                isSentToKitchen: true
            }))

            // Check if we have an existing order for this table
            // Fix: Do NOT merge into AWAITING_PAYMENT orders. Create new one instead.
            const currentOrder = currentOrderId ? orders.find(o => o.id === currentOrderId) : null
            let targetOrderId = currentOrderId

            if (currentOrder && (currentOrder.status as string) === 'AWAITING_PAYMENT') {
                targetOrderId = null
            }

            const existingOrderId = targetOrderId || orders.find(
                o => o.tableId === tableId && o.status === 'PENDING'
            )?.id

            let updatedOrder
            if (existingOrderId) {
                // Add items to existing order
                updatedOrder = await addItemsToOrder(existingOrderId, itemsData)
                if (!currentOrderId) {
                    setCurrentOrder(existingOrderId)
                }
            } else {
                // Calculate total for new order
                const total = unsentItems.reduce((sum, item) => {
                    const price = item.selectedVariation?.price ?? item.price
                    return sum + price * item.quantity
                }, 0)

                // Create new order
                updatedOrder = await createOrder({
                    tableId: tableId,
                    tableNumber: tableNumber || undefined,
                    isTakeaway: !tableId,
                    pickupTime: pickupTime,
                    customerName: customerName,
                    guests: guests,
                    notes: notes,
                    total,
                    status: 'PENDING',
                    items: itemsData
                } as any)

                // Save order ID for subsequent sends
                setCurrentOrder(updatedOrder.id)
            }

            // Important: Reload cart from updated order to get orderItemIds
            // This ensures we can delete items immediately if needed
            if (updatedOrder && updatedOrder.items) {
                loadFromOrder(updatedOrder.items, updatedOrder.customerName, updatedOrder.id)
            } else {
                // Fallback: Mark items as sent locally if reload fails
                unsentItems.forEach(item => {
                    updateItem(item.cartItemId, { isSentToKitchen: true })
                })
            }

            // Update table status to OCCUPATO
            if (tableId) {
                await updateTableStatus(tableId, 'OCCUPATO')
            }

            success(t('orders.sendToKitchen'))
        } catch (e) {
            error(t('ui.error'))
            log.error('Send to kitchen error:', e)
        }
    }

    const handleCheckout = async (method: 'CASH' | 'CARD', details: OrderDetails) => {
        try {
            // Check if we have an existing order
            const existingOrderId = currentOrderId || orders.find(
                o => o.tableId === tableId && o.status === 'PENDING'
            )?.id

            // Handle Partial Checkout (Items selection)
            if (details.selectedItems && details.selectedItems.length > 0) {
                if (!existingOrderId) throw new Error('Cannot partial checkout without existing order')

                // 1. Create a NEW COMPLETED order for these items
                const subtotal = details.selectedItems.reduce((sum: number, item: OrderItem) => {
                    const price = item.selectedVariation?.price ?? item.price
                    return sum + price * item.quantity
                }, 0)

                await createOrder({
                    tableId: null, // Don't assign to table as it's a paid split
                    isTakeaway: details.isTakeaway,
                    customerName: `${details.customerName} (Parziale)`,
                    guests: 1,
                    notes: `PAGAMENTO PARZIALE da ${details.customerName}`,
                    total: subtotal,
                    paymentMethod: method,
                    status: 'COMPLETED',
                    items: details.selectedItems.map((i: OrderItem) => ({
                        productId: i.id,
                        quantity: i.quantity,
                        course: i.course,
                        selectedModifiers: i.selectedModifiers,
                        variationName: i.selectedVariation?.name,
                        variationPrice: i.selectedVariation?.price,
                        notes: i.notes,
                        isSentToKitchen: true
                    }))
                } as any)

                // 2. Remove items from existing order in backend
                for (const item of details.selectedItems) {
                    if (item.orderItemId) {
                        const result = await useOrdersStore.getState().removeOrderItem(existingOrderId, item.orderItemId)
                        if (result.orderDeleted) {
                            // Entire order was paid off
                            clear()
                            setCurrentOrder(null)
                            if (tableId) await updateTableStatus(tableId, 'LIBERO')
                            success(t('cashRegister.closeRegister'))
                            navigate('/tables')
                            return
                        }
                    }
                }

                // 3. Refresh cart from updated order
                const freshOrder = orders.find(o => o.id === existingOrderId)
                if (freshOrder) {
                    await useOrdersStore.getState().fetchOrders()
                    const updatedOrder = useOrdersStore.getState().orders.find(o => o.id === existingOrderId)
                    if (updatedOrder) loadFromOrder(updatedOrder.items, updatedOrder.customerName, updatedOrder.id)
                }

                success(`Pagati ${details.selectedItems.length} prodotti!`)
                return
            }

            // Normal Checkout (Full Order)
            if (existingOrderId) {
                // Update existing order status to COMPLETED
                await updateOrderForCheckout(existingOrderId, {
                    status: details.isTakeaway ? 'READY' : 'COMPLETED',
                    paymentMethod: method,
                    customerName: details.customerName,
                    notes: details.notes
                })
            } else {
                // No existing order - create new completed order
                const total = items.reduce((sum, item) => {
                    const price = item.selectedVariation?.price ?? item.price
                    return sum + price * item.quantity
                }, 0)

                await createOrder({
                    tableId: tableId,
                    tableNumber: tableNumber || undefined,
                    isTakeaway: !tableId,
                    pickupTime: details.pickupTime,
                    customerName: details.customerName,
                    guests: details.guests,
                    notes: details.notes,
                    total,
                    paymentMethod: method,
                    status: details.isTakeaway ? 'READY' : 'COMPLETED',
                    items: items.map(i => ({
                        productId: i.id,
                        quantity: i.quantity,
                        course: i.course,
                        selectedModifiers: i.selectedModifiers,
                        variationName: i.selectedVariation?.name,
                        variationPrice: i.selectedVariation?.price,
                        notes: i.notes,
                        isSentToKitchen: true
                    }))
                } as any)
            }

            // Clear cart and currentOrderId
            clear()
            setCurrentOrder(null)

            // Update table status to LIBERO
            if (tableId && !details.isTakeaway) {
                await updateTableStatus(tableId, 'LIBERO')
            }
            success(t('cashRegister.closeRegister'))
            navigate('/tables')
        } catch (e) {
            error(t('ui.error'))
            log.error('Checkout error:', e)
        }
    }

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden relative">
            {/* Search Bar - Tightened Spacing */}
            <div className="pt-2 pb-1 md:py-2 w-full px-4 md:px-8">
                <div className="relative group">
                    <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors text-xs"></i>
                    <input
                        type="text"
                        placeholder="Cerca prodotti..."
                        className="w-full bg-gray-100 border-none rounded-xl py-2 md:py-3 pl-10 pr-4 text-xs md:text-sm text-gray-700 focus:ring-2 focus:ring-blue-200 outline-none transition-all shadow-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Takeaway Order Selector Modal */}
            {
                showTakeawaySelector && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <div className="bg-white rounded-[32px] w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                                <h3 className="text-xl font-black text-gray-900 flex items-center gap-2">
                                    <i className="fa-solid fa-bag-shopping text-orange-500"></i>
                                    Ordini Asporto Attivi
                                </h3>
                                <button onClick={() => setShowTakeawaySelector(false)} className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                                    <i className="fa-solid fa-times"></i>
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                                {takeawayOrders.map(order => (
                                    <button
                                        key={order.id}
                                        onClick={() => {
                                            loadFromOrder(order.items, order.customerName, order.id)
                                            setCurrentOrder(order.id)
                                            setShowTakeawaySelector(false)
                                            success(`Ripreso ordine di ${order.customerName || 'Cliente'}`)
                                        }}
                                        className="w-full bg-gray-50 hover:bg-orange-50 border border-gray-100 hover:border-orange-200 rounded-2xl p-4 text-left transition-all active:scale-[0.98] flex items-center justify-between"
                                    >
                                        <div>
                                            <p className="font-black text-gray-900">{order.customerName || 'Cliente Asporto'}</p>
                                            <p className="text-[10px] font-bold text-gray-500 uppercase">
                                                {order.items.length} prodotti • Totale: €{order.total.toFixed(2)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs font-black text-orange-600">
                                                {new Date(order.createdAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                            <div className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase ${order.status === 'READY' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                                                {order.status}
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                            <div className="p-4 bg-gray-50">
                                <button
                                    onClick={() => {
                                        clear()
                                        setCurrentOrder(null)
                                        setShowTakeawaySelector(false)
                                        success(t('takeaway.newOrder'))
                                    }}
                                    className="w-full py-4 bg-white border-2 border-dashed border-gray-300 rounded-2xl text-gray-500 font-black uppercase tracking-widest text-xs hover:border-blue-500 hover:text-blue-500 transition-all active:scale-[0.98]"
                                >
                                    + Inizia Nuovo Asporto
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }

            <div className="flex-1 overflow-hidden px-2 md:px-8 pb-4 md:pb-8 flex flex-col lg:flex-row gap-4">
                {/* Menu Grid - V2 */}
                <MenuDisplayV2
                    products={filteredProducts}
                    categories={categoriesForComponent}
                    onAddItem={handleAddItem}
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                    isLoading={isInitialLoading}
                />

                {/* Mobile Cart Toggle - Reverted to Circle */}
                <div className="lg:hidden fixed bottom-32 right-6 z-40">
                    <button
                        onClick={() => setIsCartOpen(true)}
                        className="w-16 h-16 bg-blue-600 text-white rounded-full shadow-2xl flex items-center justify-center relative active:scale-95 transition-transform"
                    >
                        <i className="fa-solid fa-basket-shopping text-xl"></i>
                        {items.length > 0 && (
                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white">
                                {items.reduce((a, b) => a + b.quantity, 0)}
                            </span>
                        )}
                    </button>
                </div>

                {/* Cart Sidebar - V2 */}
                <div className={`
          fixed inset-0 z-[60] lg:relative lg:inset-auto lg:z-0 lg:block lg:w-[420px] transition-transform duration-300
          ${isCartOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        `}>
                    <div className="absolute inset-0 bg-black/50 lg:hidden" onClick={() => setIsCartOpen(false)}></div>
                    <div className="absolute right-0 top-0 h-full w-[85%] sm:w-[420px] lg:w-full bg-white lg:shadow-none shadow-2xl">
                        <OrderSidebarV2
                            tableNumber={tableNumber}
                            onTableChange={(id, num) => {
                                if (id) navigate(`/orders/${id}`)
                            }}
                            cartItems={items}
                            customers={customers}
                            currentOrderId={currentOrderId}
                            customerName={useCartStore.getState().customerName}
                            takeawayOrdersCount={takeawayOrders.length}
                            onResumeTakeaway={() => setShowTakeawaySelector(true)}
                            onRemoveItem={handleRemoveItem}
                            onUpdateItem={handleUpdateItem}
                            onClear={clear}
                            onClose={() => setIsCartOpen(false)}
                            onSendToKitchen={handleSendToKitchen}
                            onCheckout={handleCheckout}
                        />
                    </div>
                </div>
            </div>
        </div >
    )
}
