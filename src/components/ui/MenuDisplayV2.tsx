import React, { useState } from 'react'
import { Product } from '../../../types'
import { ProductCardSkeleton } from './Skeleton'
import { EmptySearch } from './EmptyState'
import { hapticPress } from '../../utils/haptic'

interface MenuDisplayV2Props {
    products: Product[]
    categories: string[]
    onAddItem: (product: Product, variation?: any) => void
    activeSection: string
    setActiveSection: (section: string) => void
    isLoading?: boolean
}

export function MenuDisplayV2({
    products,
    categories,
    onAddItem,
    activeSection,
    setActiveSection,
    isLoading = false
}: MenuDisplayV2Props) {
    const sections = ['TUTTO', ...categories]
    const [selectedProductForVariation, setSelectedProductForVariation] = useState<Product | null>(null)

    const handleProductClick = (product: Product) => {
        if (!product.isAvailable || (product.stock !== undefined && product.stock <= 0)) {
            return
        }

        hapticPress()

        if (product.variations && product.variations.length > 0) {
            setSelectedProductForVariation(product)
        } else {
            onAddItem(product)
        }
    }

    const confirmVariation = (variation: any) => {
        if (selectedProductForVariation) {
            hapticPress()
            onAddItem(selectedProductForVariation, variation)
            setSelectedProductForVariation(null)
        }
    }

    return (
        <div className="flex-1 flex flex-col min-h-0 relative">
            {/* Sticky Category Tabs - Compact V3 */}
            <div className="sticky top-0 z-20 bg-white/90 backdrop-blur-md py-1 -mx-2 px-2 mb-1 border-b border-gray-100">
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                    {sections.map((section, index) => (
                        <button
                            key={section}
                            onClick={() => {
                                hapticPress()
                                setActiveSection(section)
                            }}
                            className={`relative px-2 py-1.5 rounded-full text-[10px] font-bold transition-all whitespace-nowrap active:scale-95 ${activeSection === section
                                ? 'bg-blue-600 text-white shadow-lg'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                        >
                            {section}
                            {/* Active indicator dot */}
                            {activeSection === section && (
                                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-blue-600 rounded-full" />
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* Product Grid - Maximum Density V3 */}
            <div
                className="flex-1 min-h-0 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-3 2xl:grid-cols-4 gap-1 md:gap-4 overflow-y-auto no-scrollbar md:custom-scrollbar pr-0.5 pb-20 md:pb-4"
            >
                {isLoading ? (
                    // Skeleton loading state
                    Array.from({ length: 6 }).map((_, i) => (
                        <ProductCardSkeleton key={i} />
                    ))
                ) : products.length === 0 ? (
                    <div className="col-span-full">
                        <EmptySearch query={activeSection} />
                    </div>
                ) : (
                    products.map((product) => {
                        const isOutOfStock = product.stock !== undefined && product.stock <= 0
                        const isDisabled = product.isAvailable === false || isOutOfStock

                        return (
                            <button
                                key={product.id}
                                onClick={() => handleProductClick(product)}
                                disabled={isDisabled}
                                className={`group bg-white rounded-xl md:rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col text-left active:scale-[0.98] h-[135px] sm:h-[180px] md:h-auto ${isDisabled ? 'opacity-60 grayscale cursor-not-allowed' : ''
                                    }`}
                            >
                                {/* Image Container (v3 - Rigid Height Optimized for 3-cols) */}
                                <div className="relative h-14 sm:h-24 md:h-44 overflow-hidden bg-gray-50 w-full flex-shrink-0">
                                    {product.image ? (
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                                            <i className="fa-solid fa-utensils text-2xl mb-1"></i>
                                            <span className="text-[8px] font-bold uppercase opacity-50">No Image</span>
                                        </div>
                                    )}

                                    {/* Category Badge - Always shown for consistency */}
                                    <div className="absolute top-1 left-1">
                                        <span className="bg-white/90 backdrop-blur-sm px-1.5 py-0.5 rounded-md text-[7px] md:text-[9px] font-bold text-blue-600 uppercase tracking-tight shadow-sm">
                                            {product.category}
                                        </span>
                                    </div>

                                    {/* Out of Stock Overlay */}
                                    {isDisabled && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                            <span className="bg-red-500 text-white px-3 py-1 rounded-lg text-[10px] font-bold uppercase">
                                                {isOutOfStock ? 'Esaurito' : 'Non Disp.'}
                                            </span>
                                        </div>
                                    )}

                                    {/* Variations Indicator */}
                                    {product.variations && product.variations.length > 0 && (
                                        <div className="absolute bottom-1 right-1">
                                            <span className="bg-black/60 backdrop-blur-sm px-1.5 py-0.5 rounded-md text-[7px] font-bold text-white">
                                                {product.variations.length} varianti
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Content (v3 - Optimized for 3-cols) */}
                                <div className="p-1.5 flex flex-col flex-1 min-h-0 justify-between bg-white overflow-hidden">
                                    <h3
                                        className="text-[11px] md:text-base font-black text-gray-900 line-clamp-2 leading-tight flex-1"
                                    >
                                        {product.name}
                                    </h3>

                                    <div className="mt-1 flex items-center justify-between pt-1 border-t border-gray-100 flex-shrink-0">
                                        <div className="flex flex-col">
                                            <span className="text-[11px] md:text-lg font-black text-gray-900">
                                                €{(product.variations && product.variations.length > 0
                                                    ? Math.min(...product.variations.map(v => v.price || 0))
                                                    : (product.price || 0)).toFixed(2)}
                                            </span>
                                        </div>

                                        {!isDisabled && (
                                            <div className="w-5 h-5 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 flex-shrink-0">
                                                <i className="fa-solid fa-plus text-[8px]"></i>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </button>
                        )
                    })
                )}
            </div>

            {/* Variation Selection Modal */}
            {selectedProductForVariation && (
                <div className="fixed inset-0 z-[60] flex items-end lg:items-center justify-center p-0 lg:p-4">
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => setSelectedProductForVariation(null)}
                    />
                    <div className="bg-white w-full lg:max-w-sm lg:rounded-3xl rounded-t-3xl shadow-2xl relative z-10 overflow-hidden animate-slide-up">
                        {/* Product Image Header */}
                        {selectedProductForVariation.image && (
                            <div className="h-40 overflow-hidden">
                                <img
                                    src={selectedProductForVariation.image}
                                    alt=""
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        )}

                        <div className="p-6">
                            <h3 className="text-xl font-black text-gray-900 mb-1">
                                {selectedProductForVariation.name}
                            </h3>
                            <p className="text-sm text-gray-500 mb-6">Seleziona una variante</p>

                            <div className="flex flex-col gap-2">
                                {selectedProductForVariation.variations?.map((v, i) => (
                                    <button
                                        key={i}
                                        onClick={() => confirmVariation(v)}
                                        className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 hover:bg-blue-50 border-2 border-transparent hover:border-blue-200 transition-all active:scale-[0.98]"
                                    >
                                        <span className="font-bold text-gray-800">{v.name}</span>
                                        <span className="font-black text-gray-900">€{v.price.toFixed(2)}</span>
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={() => setSelectedProductForVariation(null)}
                                className="w-full mt-6 py-4 rounded-2xl bg-gray-100 text-gray-500 text-sm font-bold uppercase tracking-wide hover:bg-gray-200 transition-colors active:scale-[0.98]"
                            >
                                Annulla
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up {
          animation: slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
        </div>
    )
}

export default MenuDisplayV2
