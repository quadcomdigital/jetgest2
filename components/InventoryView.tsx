
import React, { useState } from 'react';
import { Product, Variation, BOMItem } from '../types';
import { t } from '../src/lib/i18n';

import { usePrintAreasStore } from '../src/stores/usePrintAreasStore';

interface InventoryViewProps {
  products: Product[];
  categories: string[];
  onUpdateProduct: (p: Product) => void;
  onAddProduct: (p: Product) => void;
  onUpdateCategories: (cats: string[]) => void;
}

const InventoryView: React.FC<InventoryViewProps> = ({ products, categories, onUpdateProduct, onAddProduct, onUpdateCategories }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<'GENERAL' | 'VARIATIONS' | 'BOM'>('GENERAL');

  const { printAreas, fetchPrintAreas } = usePrintAreasStore();

  React.useEffect(() => {
    fetchPrintAreas();
  }, [fetchPrintAreas]);

  // Category Management State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    stock: 0,
    price: 0,
    unit: 'PEZZO',
    category: categories[0] || 'DISPENSA',
    isAvailable: true,
    variations: [],
    bom: []
  });

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openAdd = () => {
    setEditingProduct(null);
    setFormData({ name: '', stock: 0, price: 0, unit: 'PEZZO', category: categories[0] || 'DISPENSA', isAvailable: true, image: '', variations: [], bom: [] });
    setActiveTab('GENERAL');
    setIsModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      ...p,
      stock: p.stock ?? 0,
      isAvailable: p.isAvailable ?? true,
      variations: p.variations || [],
      bom: p.bom || []
    });
    setActiveTab('GENERAL');
    setIsModalOpen(true);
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

  // --- Category Logic ---
  const handleAddCategory = () => {
    if (newCategory && !categories.includes(newCategory.toUpperCase())) {
      onUpdateCategories([...categories, newCategory.toUpperCase()]);
      setNewCategory('');
    }
  };

  const handleDeleteCategory = (cat: string) => {
    if (confirm(t('inventory.confirmDeleteCategory', { category: cat }))) {
      onUpdateCategories(categories.filter(c => c !== cat));
    }
  };

  const handleQuickAvailabilityToggle = (product: Product) => {
    onUpdateProduct({
      ...product,
      isAvailable: !product.isAvailable
    });
  };

  const getStockStatus = (stock: number = 0) => {
    if (stock <= 0) return { label: 'Esaurito', color: 'bg-red-100 text-red-600' };
    if (stock < 10) return { label: 'Basso', color: 'bg-amber-100 text-amber-600' };
    return { label: 'Ok', color: 'bg-green-100 text-green-600' };
  };

  // --- Variation Logic ---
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

  // --- BOM Logic ---
  const addBOMItem = () => {
    const availableIngredients = products.filter(p => p.id !== editingProduct?.id);
    if (availableIngredients.length === 0) return;

    setFormData(prev => ({
      ...prev,
      bom: [...(prev.bom || []), { ingredientId: availableIngredients[0].id, quantity: 1 }]
    }));
  };

  const updateBOMItem = (index: number, field: keyof BOMItem, value: string | number) => {
    const newBOM = [...(formData.bom || [])];
    newBOM[index] = { ...newBOM[index], [field]: value };
    setFormData(prev => ({ ...prev, bom: newBOM }));
  };

  const removeBOMItem = (index: number) => {
    const newBOM = [...(formData.bom || [])];
    newBOM.splice(index, 1);
    setFormData(prev => ({ ...prev, bom: newBOM }));
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#fafafa]">

      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto p-2 md:p-12 pb-24 md:pb-12 custom-scrollbar">
        <div className="max-w-7xl mx-auto">
          <header className="flex flex-col md:flex-row md:items-center justify-between mb-2 md:mb-4 gap-2 md:gap-4 shrink-0">
            <div>
              <h1 className="text-lg md:text-3xl font-black text-gray-900">{t('inventory.title')}</h1>
              <p className="text-[10px] md:text-sm text-gray-500 font-medium">Gestione scorte e prodotti.</p>
            </div>
            <div className="flex flex-col md:flex-row gap-2 md:gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <i className="fa-solid fa-search absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xs md:text-sm"></i>
                <input
                  type="text"
                  placeholder="Cerca..."
                  className="w-full bg-white border border-gray-100 rounded-xl md:rounded-2xl py-2 md:py-3 pl-9 md:pl-12 pr-3 md:pr-4 text-xs md:text-sm font-bold outline-none focus:border-blue-500 transition-colors shadow-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex gap-1.5 md:gap-2">
                <button
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="bg-white text-gray-700 px-3 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-sm border border-gray-100 flex items-center justify-center gap-1.5 md:gap-2 hover:bg-gray-50"
                >
                  <i className="fa-solid fa-tags text-[10px] md:text-xs"></i> <span className="hidden md:inline">Cat</span>
                </button>
                <button
                  onClick={openAdd}
                  className="bg-[#2563eb] text-white px-4 md:px-8 py-2 md:py-3 rounded-xl md:rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center justify-center gap-1.5 md:gap-2 hover:bg-blue-700 transition-colors active:scale-95"
                >
                  <i className="fa-solid fa-plus text-[10px] md:text-xs"></i> Nuovo
                </button>
              </div>
            </div>
          </header>

          {/* Mobile Compact Rows */}
          <div className="flex flex-col gap-2 md:hidden">
            {filteredProducts.map((product) => {
              const stockStatus = getStockStatus(product.stock);
              const hasBOM = product.bom && product.bom.length > 0;

              return (
                <div key={product.id} className="bg-white p-2 rounded-2xl shadow-sm border border-gray-50 flex gap-3 items-center">
                  {/* Image & Stock Badge */}
                  <div className="w-14 h-14 rounded-xl bg-gray-100 overflow-hidden shrink-0 relative border border-gray-100">
                    <img src={product.image || 'https://via.placeholder.com/150'} className={`w-full h-full object-cover ${!product.isAvailable ? 'grayscale opacity-50' : ''}`} alt="" />

                    <div className="absolute bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm p-0.5 text-center border-t border-gray-100">
                      {hasBOM ? (
                        <span className="text-[8px] font-black text-purple-600 uppercase">BOM</span>
                      ) : (
                        <span className={`text-[9px] font-black ${stockStatus.color.replace('bg-', 'text-').replace('100', '600')}`}>
                          {product.stock}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
                    <div className="flex justify-between items-start">
                      <h3 className={`font-bold text-gray-900 text-sm leading-tight truncate pr-2 ${!product.isAvailable ? 'line-through text-gray-400' : ''}`}>{product.name}</h3>
                      <button
                        onClick={() => openEdit(product)}
                        className="w-7 h-7 flex items-center justify-center bg-gray-50 rounded-lg text-blue-600 hover:bg-blue-50"
                      >
                        <i className="fa-solid fa-pen text-[10px]"></i>
                      </button>
                    </div>

                    <div className="flex justify-between items-center mt-1">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-gray-400 uppercase">{product.category}</span>
                        <span className="text-xs font-black text-gray-900">€{product.price.toFixed(2)}</span>
                      </div>

                      <button
                        onClick={() => handleQuickAvailabilityToggle(product)}
                        className={`w-10 h-6 rounded-full relative transition-colors ${product.isAvailable ? 'bg-green-500' : 'bg-gray-200'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${product.isAvailable ? 'left-5' : 'left-1'}`}></div>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredProducts.length === 0 && (
              <div className="text-center py-10 opacity-50">
                <p className="text-xs font-bold uppercase">Nessun prodotto trovato</p>
              </div>
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-[40px] shadow-sm overflow-hidden border border-gray-50">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-50 bg-gray-50/50">
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Prodotto</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Info</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Stock</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Stato</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Disponibile</th>
                  <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const stockStatus = getStockStatus(product.stock);
                  const hasBOM = product.bom && product.bom.length > 0;
                  const hasVariations = product.variations && product.variations.length > 0;

                  return (
                    <tr key={product.id} className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                            <img src={product.image || 'https://via.placeholder.com/150'} className={`w-full h-full object-cover transition-opacity ${!product.isAvailable ? 'opacity-50 grayscale' : ''}`} alt="" />
                          </div>
                          <div>
                            <p className={`font-bold text-gray-900 ${!product.isAvailable ? 'text-gray-400 line-through decoration-2' : ''}`}>{product.name}</p>
                            <p className="text-[10px] font-bold text-gray-400 uppercase">€{product.price.toFixed(2)} / {product.unit}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <div className="flex flex-col gap-1 items-center">
                          <span className="px-3 py-1 bg-gray-100 text-gray-500 rounded-lg text-[9px] font-bold uppercase">
                            {product.category}
                          </span>
                          <div className="flex gap-1">
                            {hasBOM && <span className="text-[9px] font-bold text-purple-500 bg-purple-50 px-1.5 py-0.5 rounded">BOM</span>}
                            {hasVariations && <span className="text-[9px] font-bold text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded">VAR</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        {hasBOM ? (
                          <span className="text-xs font-bold text-gray-400 italic">--</span>
                        ) : (
                          <>
                            <span className="text-sm font-black text-gray-700">{product.stock || 0}</span>
                            <span className="text-[10px] text-gray-400 ml-1 font-bold">{product.unit}</span>
                          </>
                        )}
                      </td>
                      <td className="px-8 py-5 text-center">
                        {hasBOM ? (
                          <span className="px-3 py-1 rounded-lg text-[9px] font-bold uppercase bg-gray-100 text-gray-500">Composto</span>
                        ) : (
                          <span className={`px-3 py-1 rounded-lg text-[9px] font-bold uppercase ${stockStatus.color}`}>
                            {stockStatus.label}
                          </span>
                        )}
                      </td>
                      <td className="px-8 py-5 text-center">
                        <div className="flex justify-center">
                          <button
                            onClick={() => handleQuickAvailabilityToggle(product)}
                            className={`w-10 h-5 rounded-full relative transition-colors ${product.isAvailable ? 'bg-green-500' : 'bg-gray-300'}`}
                          >
                            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${product.isAvailable ? 'left-5' : 'left-1'}`}></div>
                          </button>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(product)}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:text-[#2563eb] hover:bg-blue-50 transition-all"
                          >
                            <i className="fa-solid fa-pen-to-square"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Category Management Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsCategoryModalOpen(false)}></div>
          <div className="bg-white w-full max-w-sm rounded-[32px] p-8 shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-black text-gray-900 mb-4">Gestione Categorie</h3>
            <div className="flex gap-2 mb-6">
              <input
                type="text"
                placeholder="Nuova Categoria"
                className="flex-1 bg-gray-50 border-none rounded-2xl py-3 px-4 text-sm font-bold outline-none"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              />
              <button
                onClick={handleAddCategory}
                disabled={!newCategory}
                className="bg-blue-600 text-white rounded-xl w-12 flex items-center justify-center disabled:opacity-50"
              >
                <i className="fa-solid fa-plus"></i>
              </button>
            </div>

            <div className="max-h-[300px] overflow-y-auto space-y-2">
              {categories.map(cat => (
                <div key={cat} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                  <span className="text-xs font-bold text-gray-700">{cat}</span>
                  <button onClick={() => handleDeleteCategory(cat)} className="text-red-400 hover:text-red-600">
                    <i className="fa-solid fa-trash text-xs"></i>
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => setIsCategoryModalOpen(false)}
              className="w-full mt-6 bg-gray-100 text-gray-500 py-3 rounded-xl font-bold uppercase text-xs tracking-widest"
            >
              Chiudi
            </button>
          </div>
        </div>
      )}

      {/* Edit/Add Modal - Optimized for Mobile (Bottom Sheet Style) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white w-full max-w-2xl h-[92vh] md:h-auto md:max-h-[90vh] rounded-t-[32px] md:rounded-[40px] shadow-2xl relative z-10 overflow-hidden animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-200 flex flex-col">

            {/* Modal Tabs */}
            <div className="flex border-b border-gray-100 px-6 md:px-8 pt-6 md:pt-8 overflow-x-auto no-scrollbar shrink-0 gap-6">
              <button
                onClick={() => setActiveTab('GENERAL')}
                className={`pb-4 text-xs font-black uppercase tracking-widest transition-colors whitespace-nowrap ${activeTab === 'GENERAL' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                Generale
              </button>
              <button
                onClick={() => setActiveTab('VARIATIONS')}
                className={`pb-4 text-xs font-black uppercase tracking-widest transition-colors whitespace-nowrap ${activeTab === 'VARIATIONS' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                Varianti
              </button>
              <button
                onClick={() => setActiveTab('BOM')}
                className={`pb-4 text-xs font-black uppercase tracking-widest transition-colors whitespace-nowrap ${activeTab === 'BOM' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                Scheda Tecnica
              </button>
            </div>

            <div className="p-3 md:p-10 overflow-y-auto custom-scrollbar flex-1 pb-safe">
              <h2 className="text-base md:text-2xl font-black text-gray-900 mb-3 md:mb-6">
                {editingProduct ? t('inventory.editProduct', { name: editingProduct.name }) : t('inventory.newProduct')}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-3 md:space-y-6">

                {activeTab === 'GENERAL' && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                      <div className="md:col-span-2">
                        <label className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome Prodotto</label>
                        <input
                          required
                          type="text"
                          className="w-full bg-gray-50 border-none rounded-xl md:rounded-2xl py-2 px-3 md:py-4 md:px-6 mt-1 md:mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-xs md:text-base font-bold text-gray-800"
                          value={formData.name}
                          onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Stock Attuale</label>
                        <input
                          type="number"
                          className="w-full bg-gray-50 border-none rounded-xl md:rounded-2xl py-2 px-3 md:py-4 md:px-6 mt-1 md:mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all font-bold text-base md:text-lg"
                          value={formData.stock}
                          onChange={e => setFormData({ ...formData, stock: parseInt(e.target.value) })}
                          disabled={formData.bom && formData.bom.length > 0}
                        />
                        {formData.bom && formData.bom.length > 0 && (
                          <p className="text-[9px] text-purple-500 mt-1 font-bold">Gestito da BOM</p>
                        )}
                      </div>
                      <div>
                        <label className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Unità</label>
                        <input
                          type="text"
                          className="w-full bg-gray-50 border-none rounded-xl md:rounded-2xl py-2 px-3 md:py-4 md:px-6 mt-1 md:mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-xs md:text-sm font-bold"
                          value={formData.unit}
                          onChange={e => setFormData({ ...formData, unit: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Prezzo Base (€)</label>
                        <input
                          required
                          type="number"
                          step="0.01"
                          className="w-full bg-gray-50 border-none rounded-xl md:rounded-2xl py-2 px-3 md:py-4 md:px-6 mt-1 md:mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-xs md:text-sm font-bold"
                          value={formData.price}
                          onChange={e => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                        />
                      </div>
                      <div>
                        <label className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Categoria</label>
                        <select
                          className="w-full bg-gray-50 border-none rounded-xl md:rounded-2xl py-2 px-3 md:py-4 md:px-6 mt-1 md:mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all appearance-none text-xs md:text-sm font-bold"
                          value={formData.category}
                          onChange={e => setFormData({ ...formData, category: e.target.value })}
                        >
                          {categories.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="text-[9px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Area di Stampa</label>
                        <select
                          className="w-full bg-gray-50 border-none rounded-xl md:rounded-2xl py-2 px-3 md:py-4 md:px-6 mt-1 md:mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all appearance-none text-xs md:text-sm font-bold"
                          value={formData.printAreaId || ''}
                          onChange={e => setFormData({ ...formData, printAreaId: e.target.value || null })}
                        >
                          <option value="">Nessuna (Non stampare)</option>
                          {printAreas.map(area => (
                            <option key={area.id} value={area.id}>{area.name} ({area.printerName})</option>
                          ))}
                        </select>
                        <p className="text-[9px] text-gray-400 mt-1 ml-1">Seleziona dove stampare la comanda per questo prodotto</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-gray-50 p-3 md:p-4 rounded-xl md:rounded-2xl cursor-pointer" onClick={() => setFormData({ ...formData, isAvailable: !formData.isAvailable })}>
                      <span className="font-bold text-gray-700 text-xs md:text-sm">Disponibile alla vendita</span>
                      <div className={`w-10 h-5 md:w-12 md:h-6 rounded-full relative transition-colors ${formData.isAvailable ? 'bg-green-500' : 'bg-gray-300'}`}>
                        <div className={`absolute top-0.5 md:top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${formData.isAvailable ? 'left-5 md:left-7' : 'left-0.5 md:left-1'}`}></div>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'VARIATIONS' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-gray-500">{t('inventory.variantsHelp')}</p>
                      <button type="button" onClick={addVariation} className="text-xs font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100">+ {t('buttons.add')}</button>
                    </div>
                    {formData.variations?.length === 0 && (
                      <div className="text-center py-8 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                        <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Nessuna variante</p>
                      </div>
                    )}
                    {formData.variations?.map((v, index) => (
                      <div key={index} className="flex gap-3 items-center bg-gray-50 p-3 rounded-2xl">
                        <input
                          type="text"
                          placeholder="Nome"
                          className="flex-[2] bg-white border-none rounded-xl py-3 px-4 text-sm outline-none font-bold text-gray-700"
                          value={v.name}
                          onChange={e => updateVariation(index, 'name', e.target.value)}
                        />
                        <input
                          type="number"
                          placeholder="Prezzo"
                          step="0.01"
                          className="flex-1 bg-white border-none rounded-xl py-3 px-4 text-sm outline-none font-bold text-gray-700"
                          value={v.price}
                          onChange={e => updateVariation(index, 'price', parseFloat(e.target.value))}
                        />
                        <button
                          type="button"
                          onClick={() => removeVariation(index)}
                          className="w-10 h-10 flex items-center justify-center bg-red-100 text-red-500 rounded-xl hover:bg-red-200"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'BOM' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-gray-500">Definisci gli ingredienti consumati da questo prodotto.</p>
                      <button type="button" onClick={addBOMItem} className="text-xs font-black text-purple-600 bg-purple-50 px-3 py-1.5 rounded-lg hover:bg-purple-100">+ {t('inventory.addIngredient')}</button>
                    </div>
                    {formData.bom?.length === 0 && (
                      <div className="text-center py-8 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                        <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Nessun ingrediente</p>
                      </div>
                    )}
                    {formData.bom?.map((item, index) => (
                      <div key={index} className="flex gap-3 items-center bg-gray-50 p-3 rounded-2xl">
                        <select
                          className="flex-[2] bg-white border-none rounded-xl py-3 px-4 text-sm outline-none font-bold text-gray-700 appearance-none"
                          value={item.ingredientId}
                          onChange={e => updateBOMItem(index, 'ingredientId', e.target.value)}
                        >
                          {products
                            .filter(p => p.id !== editingProduct?.id) // Prevent self-reference
                            .map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>
                            ))}
                        </select>
                        <input
                          type="number"
                          placeholder="Qta"
                          step="0.001"
                          className="flex-1 bg-white border-none rounded-xl py-3 px-4 text-sm outline-none font-bold text-gray-700"
                          value={item.quantity}
                          onChange={e => updateBOMItem(index, 'quantity', parseFloat(e.target.value))}
                        />
                        <button
                          type="button"
                          onClick={() => removeBOMItem(index)}
                          className="w-10 h-10 flex items-center justify-center bg-red-100 text-red-500 rounded-xl hover:bg-red-200"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-4 pt-4 border-t border-gray-100 mt-6 sticky bottom-0 bg-white z-10 pb-2 md:pb-0 md:static">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 bg-gray-100 text-gray-500 py-3 md:py-4 rounded-2xl font-bold uppercase text-xs tracking-widest hover:bg-gray-200 transition-all"
                  >
                    {t('buttons.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="flex-[2] bg-blue-600 text-white py-3 md:py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
                  >
                    {t('buttons.save')}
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

export default InventoryView;
