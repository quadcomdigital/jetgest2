
import React, { useState } from 'react';
import { Product, Variation } from '../types';

interface MenuBuilderViewProps {
  products: Product[];
  categories: string[];
  onAddProduct: (p: Product) => void;
  onUpdateProduct: (p: Product) => void;
  onDeleteProduct: (id: string) => void;
  onPreviewPublic: () => void;
}

const MenuBuilderView: React.FC<MenuBuilderViewProps> = ({ 
  products,
  categories,
  onAddProduct, 
  onUpdateProduct, 
  onDeleteProduct,
  onPreviewPublic
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    price: 0,
    category: categories[0] || 'DISPENSA',
    unit: 'PEZZO',
    image: '',
    variations: []
  });

  const openAdd = () => {
    setEditingProduct(null);
    setFormData({ name: '', price: 0, category: categories[0] || 'DISPENSA', unit: 'PEZZO', image: '', variations: [] });
    setIsModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData({ ...p, variations: p.variations || [] });
    setIsModalOpen(true);
  };

  const addVariation = () => {
    setFormData(prev => ({
      ...prev,
      variations: [...(prev.variations || []), { name: '', price: 0 }]
    }));
  };

  const updateVariation = (index: number, field: keyof Variation, value: string | number) => {
    const newVariations = [...(formData.variations || [])];
    newVariations[index] = { ...newVariations[index], [field]: value };
    setFormData(prev => ({ ...prev, variations: newVariations }));
  };

  const removeVariation = (index: number) => {
    const newVariations = [...(formData.variations || [])];
    newVariations.splice(index, 1);
    setFormData(prev => ({ ...prev, variations: newVariations }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const product: Product = {
      ...formData as Product,
      id: editingProduct ? editingProduct.id : Date.now().toString(),
    };

    if (editingProduct) {
      onUpdateProduct(product);
    } else {
      onAddProduct(product);
    }
    setIsModalOpen(false);
  };

  const copyMenuLink = () => {
    const link = "https://smart-pos.menu/live/restaurant-01";
    navigator.clipboard.writeText(link);
    alert("Link copiato negli appunti!");
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-start justify-between mb-8 md:mb-12 gap-6">
          <div className="flex-1">
            <h1 className="text-3xl font-black text-gray-900">Menu Builder</h1>
            <p className="text-gray-500 font-medium">Personalizza il tuo menu digitale e condividilo tramite QR Code.</p>
            
            <div className="flex gap-3 mt-6 overflow-x-auto no-scrollbar pb-2">
               <button 
                onClick={() => setShowShareModal(true)}
                className="bg-white border border-gray-100 text-gray-800 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:shadow-md transition-all flex items-center gap-2 whitespace-nowrap"
              >
                <i className="fa-solid fa-qrcode"></i> Link Pubblico
              </button>
              <button 
                onClick={onPreviewPublic}
                className="bg-white border border-gray-100 text-gray-800 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:shadow-md transition-all flex items-center gap-2 whitespace-nowrap"
              >
                <i className="fa-solid fa-eye"></i> Anteprima
              </button>
            </div>
          </div>
          
          <button 
            onClick={openAdd}
            className="bg-[#2563eb] text-white px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-blue-100 flex items-center justify-center gap-2 active:scale-95 transition-all w-full md:w-auto"
          >
            <i className="fa-solid fa-plus"></i> Nuovo Piatto
          </button>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 mb-24 md:mb-0">
          {products.map((product) => (
            <div key={product.id} className="bg-white rounded-[32px] overflow-hidden shadow-sm border border-gray-50 flex flex-col group">
              <div className="relative h-40 overflow-hidden bg-gray-100">
                <img src={product.image} className="w-full h-full object-cover opacity-90 group-hover:scale-110 transition-transform duration-500" alt="" />
                <div className="absolute top-4 right-4 flex gap-2">
                  <button 
                    onClick={() => openEdit(product)}
                    className="w-10 h-10 bg-white/90 backdrop-blur shadow-sm rounded-full flex items-center justify-center text-gray-600 hover:text-blue-600 transition-colors"
                  >
                    <i className="fa-solid fa-pen text-xs"></i>
                  </button>
                  <button 
                    onClick={() => onDeleteProduct(product.id)}
                    className="w-10 h-10 bg-white/90 backdrop-blur shadow-sm rounded-full flex items-center justify-center text-gray-600 hover:text-red-500 transition-colors"
                  >
                    <i className="fa-solid fa-trash text-xs"></i>
                  </button>
                </div>
              </div>
              <div className="p-6">
                <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">{product.category}</span>
                <h3 className="text-lg font-black text-gray-800 mt-1">{product.name}</h3>
                
                {product.variations && product.variations.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1">
                    {product.variations.map((v, i) => (
                      <span key={i} className="text-[9px] bg-gray-100 px-2 py-1 rounded-md text-gray-600 font-bold">{v.name}</span>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-xl font-black text-gray-900">€{product.price.toFixed(2)}</span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase">{product.unit}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Share/Link Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowShareModal(false)}></div>
           <div className="bg-white w-full max-w-md rounded-[40px] shadow-2xl relative z-10 overflow-hidden p-8 md:p-10">
               <div className="flex flex-col items-center text-center">
                    <h2 className="text-xl font-bold mb-4">Condividi Menu</h2>
                    <p className="text-sm text-gray-500 mb-6">Usa questo link per mostrare il menu ai clienti.</p>
                    <div className="bg-gray-100 p-4 rounded-xl text-xs font-mono break-all mb-4">
                      https://smart-pos.menu/live/restaurant-01
                    </div>
                    <button onClick={() => setShowShareModal(false)} className="bg-gray-100 px-6 py-3 rounded-xl text-sm font-bold">Chiudi</button>
               </div>
           </div>
        </div>
      )}

      {/* Product Modal - Optimized */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white w-full max-w-xl h-[92vh] md:h-auto md:max-h-[90vh] rounded-t-[32px] md:rounded-[40px] shadow-2xl relative z-10 overflow-hidden animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-200 flex flex-col">
            <div className="p-6 md:p-10 overflow-y-auto custom-scrollbar flex-1 pb-safe">
              <h2 className="text-2xl font-black text-gray-900 mb-8">
                {editingProduct ? 'Modifica Prodotto' : 'Nuovo Prodotto'}
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                <div className="grid grid-cols-2 gap-4 md:gap-6">
                  <div className="col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome Prodotto</label>
                    <input 
                      required
                      type="text" 
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 px-5 md:py-4 md:px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all font-bold text-gray-800"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Prezzo Base (€)</label>
                    <input 
                      required
                      type="number" 
                      step="0.01"
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 px-5 md:py-4 md:px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all font-bold text-gray-800"
                      value={formData.price}
                      onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Categoria</label>
                    <select 
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 px-5 md:py-4 md:px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all appearance-none font-bold text-gray-800"
                      value={formData.category}
                      onChange={e => setFormData({...formData, category: e.target.value})}
                    >
                      {categories.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Unità</label>
                    <input 
                      type="text" 
                      placeholder="es. PEZZO, KG"
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 px-5 md:py-4 md:px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                      value={formData.unit}
                      onChange={e => setFormData({...formData, unit: e.target.value})}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">URL Immagine</label>
                    <input 
                      type="url" 
                      className="w-full bg-gray-50 border-none rounded-2xl py-3 px-5 md:py-4 md:px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                      value={formData.image}
                      onChange={e => setFormData({...formData, image: e.target.value})}
                    />
                  </div>
                </div>

                {/* Variations Section */}
                <div className="border-t border-gray-100 pt-6 mt-6">
                  <div className="flex items-center justify-between mb-4">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Varianti (Opzionale)</label>
                    <button type="button" onClick={addVariation} className="text-xs font-bold text-blue-600 hover:text-blue-700">+ Aggiungi</button>
                  </div>
                  <div className="space-y-3">
                    {formData.variations?.map((v, index) => (
                      <div key={index} className="flex gap-3">
                        <input 
                          type="text"
                          placeholder="Nome (es. Calice)"
                          className="flex-[2] bg-gray-50 border-none rounded-xl py-3 px-4 text-sm outline-none"
                          value={v.name}
                          onChange={e => updateVariation(index, 'name', e.target.value)}
                        />
                        <input 
                          type="number"
                          placeholder="Prezzo"
                          step="0.01"
                          className="flex-1 bg-gray-50 border-none rounded-xl py-3 px-4 text-sm outline-none"
                          value={v.price}
                          onChange={e => updateVariation(index, 'price', parseFloat(e.target.value))}
                        />
                        <button 
                          type="button" 
                          onClick={() => removeVariation(index)}
                          className="w-10 h-10 flex items-center justify-center text-red-400 hover:text-red-500"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    ))}
                    {(!formData.variations || formData.variations.length === 0) && (
                      <p className="text-xs text-gray-400 italic">Nessuna variante. Verrà usato il prezzo base.</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-4 pt-4 border-t border-gray-100 mt-6 sticky bottom-0 bg-white z-10 pb-2 md:pb-0 md:static">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 bg-gray-100 text-gray-500 py-3 md:py-4 rounded-2xl font-bold uppercase text-xs tracking-widest hover:bg-gray-200 transition-all"
                  >
                    Annulla
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-blue-600 text-white py-3 md:py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
                  >
                    {editingProduct ? 'Salva Modifiche' : 'Crea Prodotto'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuBuilderView;
