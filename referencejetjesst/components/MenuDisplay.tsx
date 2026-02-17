
import React, { useState } from 'react';
import { Product } from '../types';

interface MenuDisplayProps {
  products: Product[];
  categories: string[];
  onAddItem: (product: Product, variation?: any) => void;
  activeSection: string;
  setActiveSection: (section: string) => void;
}

const MenuDisplay: React.FC<MenuDisplayProps> = ({ 
  products, 
  categories,
  onAddItem, 
  activeSection, 
  setActiveSection 
}) => {
  const sections = ['TUTTO', ...categories];
  const [selectedProductForVariation, setSelectedProductForVariation] = useState<Product | null>(null);

  const handleProductClick = (product: Product) => {
    // Inventory Check
    if (!product.isAvailable || (product.stock !== undefined && product.stock <= 0 && (!product.bom || product.bom.length === 0))) {
      return; // Can't add if out of stock
    }

    if (product.variations && product.variations.length > 0) {
      setSelectedProductForVariation(product);
    } else {
      onAddItem(product);
    }
  };

  const confirmVariation = (variation: any) => {
    if (selectedProductForVariation) {
      onAddItem(selectedProductForVariation, variation);
      setSelectedProductForVariation(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      {/* Category Pills */}
      <div className="flex gap-2 mb-4 md:mb-8 px-1 overflow-x-auto no-scrollbar shrink-0">
        {sections.map(section => (
          <button
            key={section}
            onClick={() => setActiveSection(section)}
            className={`px-4 md:px-6 py-2 rounded-full text-[10px] md:text-xs font-extrabold transition-all uppercase tracking-wider whitespace-nowrap ${
              activeSection === section 
              ? 'bg-[#2563eb] text-white shadow-md shadow-[#2563eb]/20' 
              : 'bg-[#f3f4f6] text-gray-500 hover:bg-gray-200'
            }`}
          >
            {section}
          </button>
        ))}
      </div>

      {/* Product Grid - Scrollable Container */}
      {/* pb-32 added for mobile to clear floating buttons/nav */}
      {/* no-scrollbar on mobile, custom-scrollbar on desktop */}
      <div className="flex-1 grid grid-cols-2 md:grid-cols-2 2xl:grid-cols-3 gap-3 md:gap-6 overflow-y-auto no-scrollbar md:custom-scrollbar pr-1 md:pr-4 pb-32 md:pb-4">
        {products.map((product) => {
          // Check Availability
          const isOutOfStock = product.stock !== undefined && product.stock <= 0 && (!product.bom || product.bom.length === 0);
          const isDisabled = !product.isAvailable || isOutOfStock;

          return (
            <button
              key={product.id}
              onClick={() => handleProductClick(product)}
              disabled={isDisabled}
              className={`group bg-white rounded-[24px] md:rounded-[32px] overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col text-left active:scale-[0.98] ${isDisabled ? 'opacity-60 grayscale cursor-not-allowed' : ''}`}
            >
              <div className="relative h-32 sm:h-40 md:h-48 2xl:h-56 overflow-hidden bg-gray-50 w-full">
                {product.image ? (
                  <img 
                    src={product.image} 
                    alt={product.name} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-200">
                    <i className="fa-solid fa-image text-2xl md:text-4xl"></i>
                  </div>
                )}
                
                {isDisabled && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
                    <span className="bg-red-500 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg">
                      {isOutOfStock ? 'Esaurito' : 'Non Disp.'}
                    </span>
                  </div>
                )}
                
                <div className="absolute top-2 left-2 md:top-4 md:left-4">
                  <span className="bg-white/90 backdrop-blur-sm px-2 py-0.5 md:px-3 md:py-1 rounded-lg text-[8px] md:text-[10px] font-bold text-[#2563eb] uppercase tracking-widest shadow-sm">
                    {product.category}
                  </span>
                </div>
                
                {product.variations && product.variations.length > 0 && (
                   <div className="absolute bottom-2 right-2 md:bottom-4 md:right-4">
                      <span className="bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-lg text-[8px] font-bold text-white uppercase tracking-widest shadow-sm">
                         Opzioni
                      </span>
                   </div>
                )}
              </div>

              <div className="p-3 md:p-5 flex flex-col justify-between flex-1 w-full">
                <h3 className="text-sm md:text-lg font-extrabold text-[#111827] mb-2 md:mb-4 line-clamp-2 md:line-clamp-1 group-hover:text-[#2563eb] transition-colors leading-tight">
                  {product.name}
                </h3>
                
                <div className="flex items-center justify-between mt-auto">
                  <div className="flex flex-col">
                    {product.variations && product.variations.length > 0 ? (
                      <span className="text-base md:text-lg font-black text-[#111827]">
                         Da €{Math.min(...product.variations.map(v => v.price)).toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-base md:text-xl font-black text-[#111827]">
                        €{product.price.toFixed(2)}
                      </span>
                    )}
                    
                    <span className="text-[8px] md:text-[10px] font-bold text-[#2563eb] uppercase tracking-widest mt-0.5">
                      {product.unit || 'UNITS'}
                    </span>
                  </div>
                  {!isDisabled && (
                    <div className="hidden md:block opacity-0 group-hover:opacity-100 transition-opacity">
                       <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Aggiungi</span>
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Variation Selection Modal */}
      {selectedProductForVariation && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSelectedProductForVariation(null)}></div>
          <div className="bg-white w-full max-w-sm rounded-[32px] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 md:p-8">
              <h3 className="text-xl font-black text-gray-900 mb-2">{selectedProductForVariation.name}</h3>
              <p className="text-sm text-gray-500 font-medium mb-6">Seleziona una variante:</p>
              
              <div className="flex flex-col gap-3">
                {selectedProductForVariation.variations?.map((v, i) => (
                  <button
                    key={i}
                    onClick={() => confirmVariation(v)}
                    className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 hover:bg-blue-50 border-2 border-transparent hover:border-blue-200 transition-all group active:scale-[0.98]"
                  >
                    <span className="font-bold text-gray-800 group-hover:text-blue-700">{v.name}</span>
                    <span className="font-black text-gray-900">€{v.price.toFixed(2)}</span>
                  </button>
                ))}
              </div>
              
              <button 
                onClick={() => setSelectedProductForVariation(null)}
                className="w-full mt-6 py-4 rounded-2xl bg-gray-100 text-gray-500 text-xs font-black uppercase tracking-widest hover:bg-gray-200 transition-colors"
              >
                Annulla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuDisplay;
