
import React, { useState } from 'react';
import { Product, MenuSection } from '../types';

interface PublicMenuViewProps {
  products: Product[];
  onBack: () => void;
}

const PublicMenuView: React.FC<PublicMenuViewProps> = ({ products, onBack }) => {
  const [activeCategory, setActiveCategory] = useState<MenuSection>(MenuSection.TUTTO);
  const categories = Object.values(MenuSection);

  const filteredProducts = products.filter(p => 
    activeCategory === MenuSection.TUTTO || p.category === activeCategory
  );

  return (
    <div className="fixed inset-0 z-[200] bg-white overflow-y-auto custom-scrollbar flex flex-col">
      {/* Header for Public Menu */}
      <header className="bg-white border-b border-gray-100 p-6 flex flex-col items-center gap-4 sticky top-0 z-10 shadow-sm">
        <button 
          onClick={onBack}
          className="absolute left-6 top-8 w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400"
        >
          <i className="fa-solid fa-arrow-left"></i>
        </button>
        <div className="w-16 h-16 bg-[#2563eb] rounded-3xl flex items-center justify-center text-white shadow-xl shadow-blue-100">
          <i className="fa-solid fa-utensils text-2xl"></i>
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-black text-gray-900">Il Nostro Menu</h1>
          <p className="text-xs font-bold text-blue-500 uppercase tracking-widest mt-1">Freschezza e Qualità</p>
        </div>
      </header>

      {/* Category Selection */}
      <div className="flex gap-3 p-4 overflow-x-auto no-scrollbar bg-white sticky top-[145px] z-10">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${
              activeCategory === cat 
              ? 'bg-[#2563eb] text-white shadow-lg shadow-blue-100' 
              : 'bg-gray-50 text-gray-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Menu Items */}
      <div className="p-4 space-y-4 pb-20">
        {filteredProducts.map(product => (
          <div key={product.id} className="bg-white rounded-[32px] p-4 flex gap-4 border border-gray-50 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-24 h-24 rounded-[24px] bg-gray-50 overflow-hidden shrink-0">
              <img src={product.image} className="w-full h-full object-cover" alt={product.name} />
            </div>
            <div className="flex-1 flex flex-col justify-between py-1">
              <div>
                <h3 className="text-base font-black text-gray-900 leading-tight">{product.name}</h3>
                <p className="text-[10px] font-bold text-gray-400 mt-1 uppercase">{product.category}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-lg font-black text-[#2563eb]">€{product.price.toFixed(2)}</span>
                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">{product.unit}</span>
              </div>
            </div>
          </div>
        ))}
        
        {filteredProducts.length === 0 && (
          <div className="py-20 text-center opacity-30">
            <i className="fa-solid fa-plate-wheat text-6xl mb-4"></i>
            <p className="font-bold uppercase text-xs tracking-widest">Nessun piatto in questa categoria</p>
          </div>
        )}
      </div>

      <footer className="mt-auto p-8 text-center bg-gray-50">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">SmartPOS Digital Menu</p>
      </footer>
    </div>
  );
};

export default PublicMenuView;
