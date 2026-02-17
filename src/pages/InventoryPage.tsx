import React, { useEffect, useState, useMemo } from 'react'
import { useProductsStore } from '../stores/useProductsStore'
import { useCategoriesStore } from '../stores/useCategoriesStore'
import InventoryView from '../../components/InventoryView'
import { log } from '../lib/logger'
import { Product, BOMItem } from '../types'

type TabType = 'PRODOTTI' | 'BOM'

export default function InventoryPage() {
    const { products, fetchProducts, updateProduct } = useProductsStore()
    const { categories, fetchCategories } = useCategoriesStore()
    const [activeTab, setActiveTab] = useState<TabType>('PRODOTTI')
    const [bomSearch, setBomSearch] = useState('')

    useEffect(() => {
        fetchProducts()
        fetchCategories()
    }, [fetchProducts, fetchCategories])

    // Transform to match original component interface
    const productsForComponent = products.map(p => ({
        ...p,
        category: p.category?.name || '',
    }))

    const categoriesForComponent = categories.map(c => c.name)

    // Calculate BOM ingredients - products that are used as ingredients in other products' BOMs
    const bomIngredients = useMemo(() => {
        const ingredientUsage: Record<string, { product: typeof products[0], usedInCount: number, usedIn: string[] }> = {}

        products.forEach(product => {
            if (product.bom && product.bom.length > 0) {
                product.bom.forEach((bomItem: BOMItem) => {
                    const ingredientId = bomItem.ingredientId
                    if (!ingredientUsage[ingredientId]) {
                        const ingredient = products.find(p => p.id === ingredientId)
                        if (ingredient) {
                            ingredientUsage[ingredientId] = {
                                product: ingredient,
                                usedInCount: 0,
                                usedIn: []
                            }
                        }
                    }
                    if (ingredientUsage[ingredientId]) {
                        ingredientUsage[ingredientId].usedInCount++
                        ingredientUsage[ingredientId].usedIn.push(product.name)
                    }
                })
            }
        })

        return Object.values(ingredientUsage)
            .filter(item =>
                bomSearch === '' ||
                item.product.name.toLowerCase().includes(bomSearch.toLowerCase())
            )
            .sort((a, b) => b.usedInCount - a.usedInCount)
    }, [products, bomSearch])

    const handleUpdateProduct = async (product: Product) => {
        try {
            await updateProduct(product.id, product)
        } catch (e) {
            log.error('Update product error:', e)
        }
    }

    const handleAddProduct = async (product: Product) => {
        try {
            await useProductsStore.getState().addProduct(product)
            log.success('Product added successfully')
        } catch (error) {
            log.error('Failed to add product:', error)
        }
    }

    const handleUpdateCategories = async (cats: string[]) => {
        // Categories are managed separately, this is a placeholder
        log.db('Update categories:', cats)
    }

    const handleToggleIngredientAvailability = async (ingredientId: string, currentAvailability: boolean) => {
        const ingredient = products.find(p => p.id === ingredientId)
        if (ingredient) {
            await updateProduct(ingredientId, {
                ...ingredient,
                isAvailable: !currentAvailability
            })
        }
    }

    return (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#fafafa]">
            {/* Tab Header */}
            <div className="px-2 md:px-12 pt-1.5 md:pt-6 shrink-0">
                <div className="max-w-7xl mx-auto">
                    <div className="flex gap-1.5 md:gap-2 mb-2 md:mb-4">
                        <button
                            onClick={() => setActiveTab('PRODOTTI')}
                            className={`px-3 md:px-6 py-1.5 md:py-3 rounded-xl md:rounded-2xl font-bold text-[10px] md:text-xs uppercase tracking-widest flex items-center gap-1.5 md:gap-2 transition-all ${activeTab === 'PRODOTTI'
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'
                                }`}
                        >
                            <i className="fa-solid fa-box text-[10px] md:text-xs"></i>
                            Prodotti
                        </button>
                        <button
                            onClick={() => setActiveTab('BOM')}
                            className={`px-3 md:px-6 py-1.5 md:py-3 rounded-xl md:rounded-2xl font-bold text-[10px] md:text-xs uppercase tracking-widest flex items-center gap-1.5 md:gap-2 transition-all ${activeTab === 'BOM'
                                ? 'bg-purple-600 text-white shadow-lg shadow-purple-200'
                                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'
                                }`}
                        >
                            <i className="fa-solid fa-puzzle-piece text-[10px] md:text-xs"></i>
                            Ingredienti (BOM)
                            {bomIngredients.length > 0 && (
                                <span className={`px-1.5 md:px-2 py-0.5 rounded-full text-[9px] md:text-[10px] ${activeTab === 'BOM' ? 'bg-white/20' : 'bg-purple-100 text-purple-600'
                                    }`}>
                                    {bomIngredients.length}
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Content */}
            {activeTab === 'PRODOTTI' && (
                <InventoryView
                    products={productsForComponent}
                    categories={categoriesForComponent}
                    onUpdateProduct={handleUpdateProduct}
                    onAddProduct={handleAddProduct}
                    onUpdateCategories={handleUpdateCategories}
                />
            )}

            {activeTab === 'BOM' && (
                <div className="flex-1 overflow-y-auto p-2 md:p-12 custom-scrollbar">
                    <div className="max-w-5xl mx-auto">
                        {/* Header */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
                            <div>
                                <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
                                    <span className="w-10 h-10 bg-purple-100 rounded-2xl flex items-center justify-center">
                                        <i className="fa-solid fa-puzzle-piece text-purple-600"></i>
                                    </span>
                                    Ingredienti BOM
                                </h2>
                                <p className="text-gray-500 font-medium mt-1 text-sm">
                                    Gestisci disponibilità degli ingredienti usati nelle schede tecniche
                                </p>
                            </div>
                            <div className="relative w-full md:w-64">
                                <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                                <input
                                    type="text"
                                    placeholder="Cerca ingrediente..."
                                    className="w-full bg-white border border-gray-100 rounded-2xl py-3 pl-12 pr-4 text-sm font-bold outline-none focus:border-purple-500 transition-colors shadow-sm"
                                    value={bomSearch}
                                    onChange={(e) => setBomSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Info Banner */}
                        <div className="bg-purple-50 border border-purple-100 rounded-2xl p-3 mb-4 flex items-start gap-3">
                            <i className="fa-solid fa-circle-info text-purple-500 mt-0.5"></i>
                            <p className="text-sm text-purple-700">
                                <strong>Nota:</strong> Disabilitando un ingrediente, i prodotti che lo utilizzano potrebbero
                                non essere più disponibili per la vendita.
                            </p>
                        </div>

                        {/* Ingredients List */}
                        {bomIngredients.length === 0 ? (
                            <div className="text-center py-16 bg-white rounded-3xl border border-gray-100">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <i className="fa-solid fa-puzzle-piece text-2xl text-gray-300"></i>
                                </div>
                                <p className="font-bold text-gray-400 uppercase text-xs tracking-widest">
                                    {bomSearch ? 'Nessun ingrediente trovato' : 'Nessun ingrediente BOM'}
                                </p>
                                <p className="text-gray-400 text-sm mt-2">
                                    {bomSearch
                                        ? 'Prova con un altro termine di ricerca'
                                        : 'Aggiungi schede tecniche ai prodotti per vedere gli ingredienti qui'
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="bg-white rounded-3xl shadow-sm border border-gray-50 overflow-hidden">
                                {/* Desktop Table */}
                                <div className="hidden md:block">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-gray-50 bg-gray-50/50">
                                                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Ingrediente</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Stock</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Usato in</th>
                                                <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Disponibile</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {bomIngredients.map(({ product, usedInCount, usedIn }) => {
                                                const isLowStock = (product.stock ?? 0) <= 0
                                                const isUnavailable = !product.isAvailable

                                                return (
                                                    <tr
                                                        key={product.id}
                                                        className={`border-b border-gray-50 hover:bg-gray-50/50 transition-colors ${isUnavailable ? 'bg-red-50/30' : ''
                                                            }`}
                                                    >
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isLowStock || isUnavailable
                                                                    ? 'bg-red-100 text-red-500'
                                                                    : 'bg-purple-100 text-purple-600'
                                                                    }`}>
                                                                    <i className="fa-solid fa-cubes text-sm"></i>
                                                                </div>
                                                                <div>
                                                                    <p className={`font-bold ${isUnavailable ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                                                                        {product.name}
                                                                    </p>
                                                                    <p className="text-[10px] text-gray-400 uppercase">
                                                                        {product.category?.name || 'Senza categoria'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            <span className={`px-3 py-1.5 rounded-xl text-xs font-bold ${isLowStock
                                                                ? 'bg-red-100 text-red-600'
                                                                : 'bg-green-100 text-green-600'
                                                                }`}>
                                                                {product.stock ?? 0} {product.unit || 'pz'}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            <div className="group relative">
                                                                <span className="px-3 py-1.5 bg-gray-100 rounded-xl text-xs font-bold text-gray-600 cursor-help">
                                                                    {usedInCount} prodott{usedInCount === 1 ? 'o' : 'i'}
                                                                </span>
                                                                {usedIn.length > 0 && (
                                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                                                                        {usedIn.slice(0, 5).join(', ')}
                                                                        {usedIn.length > 5 && ` +${usedIn.length - 5} altri`}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            <button
                                                                onClick={() => handleToggleIngredientAvailability(product.id, product.isAvailable)}
                                                                className={`w-12 h-6 rounded-full relative transition-colors ${product.isAvailable ? 'bg-green-500' : 'bg-gray-300'
                                                                    }`}
                                                            >
                                                                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${product.isAvailable ? 'left-7' : 'left-1'
                                                                    }`}></div>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile Cards */}
                                <div className="md:hidden p-4 space-y-3">
                                    {bomIngredients.map(({ product, usedInCount }) => {
                                        const isLowStock = (product.stock ?? 0) <= 0
                                        const isUnavailable = !product.isAvailable

                                        return (
                                            <div
                                                key={product.id}
                                                className={`p-4 rounded-2xl border ${isUnavailable
                                                    ? 'bg-red-50 border-red-100'
                                                    : 'bg-gray-50 border-gray-100'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isLowStock || isUnavailable
                                                            ? 'bg-red-100 text-red-500'
                                                            : 'bg-purple-100 text-purple-600'
                                                            }`}>
                                                            <i className="fa-solid fa-cubes text-sm"></i>
                                                        </div>
                                                        <div>
                                                            <p className={`font-bold ${isUnavailable ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                                                                {product.name}
                                                            </p>
                                                            <p className="text-[10px] text-gray-400">
                                                                Usato in {usedInCount} prodott{usedInCount === 1 ? 'o' : 'i'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleToggleIngredientAvailability(product.id, product.isAvailable)}
                                                        className={`w-12 h-6 rounded-full relative transition-colors ${product.isAvailable ? 'bg-green-500' : 'bg-gray-300'
                                                            }`}
                                                    >
                                                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${product.isAvailable ? 'left-7' : 'left-1'
                                                            }`}></div>
                                                    </button>
                                                </div>
                                                <div className="flex gap-2">
                                                    <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${isLowStock
                                                        ? 'bg-red-100 text-red-600'
                                                        : 'bg-green-100 text-green-600'
                                                        }`}>
                                                        Stock: {product.stock ?? 0}
                                                    </span>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

