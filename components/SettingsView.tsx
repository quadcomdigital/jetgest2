
import React, { useState, useEffect } from 'react';
import { PrinterConfig, PrintArea } from '../types';
import { usePrintAreasStore } from '../src/stores/usePrintAreasStore';
import { CouponManager } from './ui/CouponManager';

import { useSettingsStore } from '../src/stores/useSettingsStore';

interface SettingsViewProps {
  // Config passed from parent is now ignored in favor of store, but kept for type compat if needed temporarily
  // We opt to make them optional or ignore them
  config?: any;
  onSave?: any;
}

// ... types ...
type TabType = 'PRINTER' | 'AREAS' | 'RECEIPT' | 'COUPONS' | 'APPEARANCE';

const DEFAULT_TEMPLATE = `[C][SIZE=2]SmartPOS Restaurant[/SIZE]
[C]Via Roma 123, Milano
[C]P.IVA 12345678901
[LINE]
[L]Tavolo: {{Table}}
[R]Data: {{Date}}
[LINE]
{{Items}}
[LINE]
[R][B]TOTALE: {{Total}}[/B]
[C]Grazie e Arrivederci!
[CUT]`;

const SettingsView: React.FC<SettingsViewProps> = () => {
  const { settings, fetchSettings, updateSettings } = useSettingsStore();
  const [formData, setFormData] = useState<any>({
    customReceiptTemplate: DEFAULT_TEMPLATE,
    printerName: '',
    printerIp: '',
    paperWidth: '80mm',
    headerText: '',
    footerText: '',
    autoPrintKitchen: true,
    appLogoUrl: '',
    primaryColor: '#2563eb'
  });

  const [activeTab, setActiveTab] = useState<TabType>('PRINTER');
  const [editingArea, setEditingArea] = useState<Partial<PrintArea> | null>(null);

  const { printAreas, fetchPrintAreas, createPrintArea, updatePrintArea, deletePrintArea, healthStatus, fetchHealth } = usePrintAreasStore();

  useEffect(() => {
    fetchPrintAreas();
    fetchSettings();
    fetchHealth();

    // Refresh health every 30 seconds
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, [fetchPrintAreas, fetchSettings, fetchHealth]);

  useEffect(() => {
    if (settings) {
      setFormData({
        ...settings,
        customReceiptTemplate: settings.customReceiptTemplate || DEFAULT_TEMPLATE,
        // Ensure UI defaults if fields are missing in DB
        printerName: settings.printerName || '',
        printerIp: settings.printerIp || '',
        paperWidth: settings.paperWidth || '80mm',
        headerText: settings.headerText || '',
        footerText: settings.footerText || '',
        autoPrintKitchen: settings.autoPrintKitchen ?? true,
        appLogoUrl: settings.appLogoUrl || '',
        primaryColor: settings.primaryColor || '#2563eb'
      });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings(formData);
    alert('Impostazioni salvate con successo!');
  };

  const handleSaveArea = async () => {
    if (!editingArea?.name || !editingArea?.printerName || !editingArea?.printerIp) return;

    if (editingArea.id) {
      await updatePrintArea(editingArea.id, editingArea);
    } else {
      await createPrintArea({
        name: editingArea.name,
        printerName: editingArea.printerName,
        printerIp: editingArea.printerIp,
        paperWidth: editingArea.paperWidth || '80mm',
        isActive: editingArea.isActive ?? true,
        sortOrder: printAreas.length
      });
    }
    setEditingArea(null);
  };

  const handleDeleteArea = async (id: string) => {
    if (confirm('Eliminare questa area di stampa?')) {
      await deletePrintArea(id);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6 md:mb-10">
          <h1 className="text-2xl md:text-3xl font-black text-gray-900">Impostazioni</h1>
          <p className="text-xs md:text-sm text-gray-500 font-medium">Configurazione stampanti, aree e ricevute.</p>
        </header>

        {/* Tabs */}
        <div className="flex p-1 bg-gray-100 rounded-xl mb-6 md:mb-8 overflow-x-auto">
          {[
            { id: 'PRINTER', label: 'Cassa', icon: 'fa-cash-register' },
            { id: 'AREAS', label: 'Aree Stampa', icon: 'fa-layer-group' },
            { id: 'RECEIPT', label: 'Ricevuta', icon: 'fa-receipt' },
            { id: 'COUPONS', label: 'Coupon', icon: 'fa-ticket' },
            { id: 'APPEARANCE', label: 'Grafica', icon: 'fa-palette' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex-1 py-3 px-4 rounded-lg text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === tab.id ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                }`}
            >
              <i className={`fa-solid ${tab.icon}`}></i>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-[32px] md:rounded-[40px] shadow-sm p-6 md:p-12 border border-gray-50">

          {/* Tab: Stampante Cassa */}
          {activeTab === 'PRINTER' && (
            <div className="space-y-6 md:space-y-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-print text-xl"></i>
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-black text-gray-900">Stampante Cassa (ESC/POS)</h3>
                  <p className="text-xs text-gray-500">Stampante per ricevute e preconti</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome Stampante</label>
                  <input
                    type="text"
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 transition-all text-sm font-bold"
                    value={formData.printerName}
                    onChange={e => setFormData({ ...formData, printerName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Indirizzo IP</label>
                  <input
                    type="text"
                    placeholder="192.168.1.200"
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 transition-all text-sm font-bold"
                    value={formData.ipAddress}
                    onChange={e => setFormData({ ...formData, ipAddress: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Formato Carta</label>
                  <div className="flex gap-4 mt-2">
                    {['58mm', '80mm'].map(size => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setFormData({ ...formData, paperWidth: size as '58mm' | '80mm' })}
                        className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all border-2 ${formData.paperWidth === size ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-transparent bg-gray-50 text-gray-500'}`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-4 mt-4 bg-gray-50 p-4 rounded-2xl">
                  <input
                    type="checkbox"
                    id="kitchen"
                    className="w-6 h-6 rounded-md text-blue-600 focus:ring-blue-500 border-gray-300 shrink-0"
                    checked={formData.autoPrintKitchen}
                    onChange={e => setFormData({ ...formData, autoPrintKitchen: e.target.checked })}
                  />
                  <label htmlFor="kitchen" className="text-xs md:text-sm font-bold text-gray-700 cursor-pointer select-none">Stampa comanda cucina automatica</label>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Intestazione Scontrino</label>
                  <textarea
                    rows={3}
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 transition-all resize-none text-sm font-bold"
                    value={formData.headerText}
                    onChange={e => setFormData({ ...formData, headerText: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Piè di pagina</label>
                  <input
                    type="text"
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 transition-all text-sm font-bold"
                    value={formData.footerText}
                    onChange={e => setFormData({ ...formData, footerText: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tab: Aree Stampa */}
          {activeTab === 'AREAS' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-layer-group text-xl"></i>
                  </div>
                  <div>
                    <h3 className="text-base md:text-lg font-black text-gray-900">Aree di Stampa</h3>
                    <p className="text-xs text-gray-500">Stampanti per comande cucina, bar, etc.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingArea({ name: '', printerName: '', printerIp: '', paperWidth: '80mm', isActive: true })}
                  className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-purple-700"
                >
                  <i className="fa-solid fa-plus"></i>
                  Nuova Area
                </button>
              </div>

              {/* Areas List */}
              <div className="space-y-3">
                {printAreas.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-2xl">
                    <i className="fa-solid fa-layer-group text-4xl text-gray-200 mb-3"></i>
                    <p className="text-sm text-gray-400">Nessuna area di stampa configurata</p>
                    <p className="text-xs text-gray-300 mt-1">Aggiungi aree per Cucina, Bar, Pizzeria...</p>
                  </div>
                ) : (
                  printAreas.map(area => (
                    <div key={area.id} className={`p-4 rounded-2xl border ${area.isActive ? 'bg-white border-gray-100' : 'bg-gray-50 border-gray-100 opacity-60'}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${area.isActive ? 'bg-purple-100 text-purple-600' : 'bg-gray-200 text-gray-400'}`}>
                            <i className="fa-solid fa-print"></i>
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{area.name}</p>
                            <div className="flex items-center gap-2">
                              <p className="text-xs text-gray-400">{area.printerIp} • {area.paperWidth}</p>
                              <div className="flex items-center gap-1">
                                <div className={`w-2 h-2 rounded-full ${healthStatus[area.id] === 'ONLINE' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                                <span className={`text-[10px] font-bold ${healthStatus[area.id] === 'ONLINE' ? 'text-green-600' : 'text-red-500'}`}>
                                  {healthStatus[area.id] || 'OFFLINE'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 bg-gray-100 rounded-lg text-[10px] font-bold text-gray-500">
                            {area._count?.products || 0} prodotti
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingArea(area)}
                            className="w-8 h-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-blue-100 hover:text-blue-600 flex items-center justify-center"
                          >
                            <i className="fa-solid fa-pen text-xs"></i>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteArea(area.id)}
                            className="w-8 h-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-red-100 hover:text-red-600 flex items-center justify-center"
                          >
                            <i className="fa-solid fa-trash text-xs"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tab: Ricevuta */}
          {activeTab === 'RECEIPT' && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-receipt text-xl"></i>
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-black text-gray-900">Template Ricevuta</h3>
                  <p className="text-xs text-gray-500">Personalizza l'aspetto del preconto</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Template Selection */}
                <div className="md:col-span-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Template</label>
                  <div className="flex gap-2 mt-2 overflow-x-auto pb-2">
                    {[
                      { id: 'standard', label: 'Standard' },
                      { id: 'compact', label: 'Compatto' },
                      { id: 'detailed', label: 'Dettagliato' },
                      { id: 'custom', label: '⚡ Custom (Avanzato)' }
                    ].map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, receiptTemplate: t.id as any })}
                        className={`flex-1 min-w-[100px] py-3 px-4 rounded-xl text-xs font-bold transition-all border-2 whitespace-nowrap ${formData.receiptTemplate === t.id
                          ? 'border-green-500 bg-green-50 text-green-700'
                          : 'border-transparent bg-gray-50 text-gray-500'
                          }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Standard Settings (Hidden if Custom) */}
                {formData.receiptTemplate !== 'custom' && (
                  <>
                    {/* Font Size */}
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Dimensione Font</label>
                      <div className="flex gap-2 mt-2">
                        {[
                          { id: 'small', label: 'Piccolo' },
                          { id: 'normal', label: 'Normale' },
                          { id: 'large', label: 'Grande' }
                        ].map(f => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setFormData({ ...formData, receiptFontSize: f.id as any })}
                            className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all border-2 ${formData.receiptFontSize === f.id
                              ? 'border-green-500 bg-green-50 text-green-700'
                              : 'border-transparent bg-gray-50 text-gray-500'
                              }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Options */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-2xl">
                        <input
                          type="checkbox"
                          id="subtotals"
                          className="w-6 h-6 rounded-md text-green-600"
                          checked={formData.showSubtotals}
                          onChange={e => setFormData({ ...formData, showSubtotals: e.target.checked })}
                        />
                        <label htmlFor="subtotals" className="text-sm font-bold text-gray-700 cursor-pointer">Mostra subtotali</label>
                      </div>
                      <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-2xl">
                        <input
                          type="checkbox"
                          id="notes"
                          className="w-6 h-6 rounded-md text-green-600"
                          checked={formData.showItemNotes}
                          onChange={e => setFormData({ ...formData, showItemNotes: e.target.checked })}
                        />
                        <label htmlFor="notes" className="text-sm font-bold text-gray-700 cursor-pointer">Mostra note prodotti</label>
                      </div>
                    </div>
                  </>
                )}

                {/* Custom Editor & Preview */}
                {formData.receiptTemplate === 'custom' && (
                  <div className="md:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6 h-[600px]">
                    {/* Editor */}
                    <div className="flex flex-col h-full bg-gray-50 rounded-2xl border-2 border-gray-100 overflow-hidden">
                      {/* Toolbar */}
                      <div className="flex flex-wrap gap-2 p-2 bg-white border-b border-gray-100">
                        {[
                          { label: 'B', tag: '[B]', close: '[/B]', title: 'Grassetto' },
                          { label: 'C', tag: '[C]', close: '[/C]', title: 'Centrato' },
                          { label: 'R', tag: '[R]', close: '[/R]', title: 'Allinea Destra' },
                          { label: 'L', tag: '[L]', close: '[/L]', title: 'Allinea Sinistra' },
                          { label: 'Big', tag: '[SIZE=2]', close: '[/SIZE]', title: 'Testo Grande' },
                          { label: 'Line', tag: '[LINE]', close: '', title: 'Linea Divisoria' },
                          { label: 'Cut', tag: '[CUT]', close: '', title: 'Taglio Carta' },
                        ].map((btn) => (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={() => {
                              const textarea = document.getElementById('templateEditor') as HTMLTextAreaElement;
                              if (!textarea) return;
                              const start = textarea.selectionStart;
                              const end = textarea.selectionEnd;
                              const text = formData.customReceiptTemplate || '';
                              const before = text.substring(0, start);
                              const selected = text.substring(start, end);
                              const after = text.substring(end);

                              const newText = before + btn.tag + selected + btn.close + after;
                              setFormData({ ...formData, customReceiptTemplate: newText });

                              // Restore focus (timeout needed for React re-render)
                              setTimeout(() => {
                                textarea.focus();
                                textarea.setSelectionRange(start + btn.tag.length, end + btn.tag.length);
                              }, 0);
                            }}
                            className="h-8 min-w-[32px] px-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold border border-gray-200"
                            title={btn.title}
                          >
                            {btn.label}
                          </button>
                        ))}
                        <div className="w-px h-6 bg-gray-200 mx-1"></div>
                        {[
                          { label: '{Date}', tag: '{{Date}}' },
                          { label: '{Table}', tag: '{{Table}}' },
                          { label: '{Items}', tag: '{{Items}}' },
                          { label: '{Total}', tag: '{{Total}}' },
                        ].map((avar) => (
                          <button
                            key={avar.label}
                            type="button"
                            onClick={() => {
                              const textarea = document.getElementById('templateEditor') as HTMLTextAreaElement;
                              const start = textarea.selectionStart || 0;
                              const text = formData.customReceiptTemplate || '';
                              const newText = text.slice(0, start) + avar.tag + text.slice(start);
                              setFormData({ ...formData, customReceiptTemplate: newText });
                            }}
                            className="h-8 px-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-[10px] font-bold border border-blue-100"
                          >
                            {avar.label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        id="templateEditor"
                        className="flex-1 w-full p-4 bg-gray-50 outline-none font-mono text-sm resize-none"
                        placeholder="Scrivi qui il tuo template ESC/POS..."
                        value={formData.customReceiptTemplate || ''}
                        onChange={(e) => setFormData({ ...formData, customReceiptTemplate: e.target.value })}
                      />
                    </div>

                    {/* Preview */}
                    <div className="flex flex-col h-full bg-white rounded-2xl border-2 border-gray-200 shadow-inner overflow-hidden relative">
                      <div className="absolute top-0 left-0 bg-yellow-300 text-yellow-900 text-[10px] font-bold px-2 py-1 rounded-br-lg z-10">
                        ANTEPRIMA CARTA 80mm
                      </div>
                      <div className="flex-1 overflow-y-auto p-4 font-mono text-sm bg-white" style={{ fontFamily: '"Courier New", Courier, monospace' }}>
                        <div className="w-[300px] mx-auto bg-white shadow-sm min-h-full">
                          {((formData.customReceiptTemplate || '')
                            .split('\n').map((line, i) => {
                              // Simple parser for preview
                              let style: React.CSSProperties = {};
                              let content = line;

                              if (content.includes('[C]')) { style.textAlign = 'center'; content = content.replace(/\[\/?C\]/g, ''); }
                              if (content.includes('[R]')) { style.textAlign = 'right'; content = content.replace(/\[\/?R\]/g, ''); }
                              if (content.includes('[B]')) { style.fontWeight = 'bold'; content = content.replace(/\[\/?B\]/g, ''); }
                              if (content.includes('[SIZE=2]')) { style.fontSize = '1.5em'; content = content.replace(/\[\/?SIZE(=2)?\]/g, ''); }

                              // Mock Variables
                              content = content.replace('{{Date}}', new Date().toLocaleString());
                              content = content.replace('{{Table}}', 'Tavolo 5');
                              content = content.replace('{{Total}}', '€ 45.50');

                              if (content.includes('{{Items}}')) {
                                return (
                                  <div key={i} className="my-2 border-y border-dashed border-gray-300 py-2 text-xs">
                                    <div className="flex justify-between font-bold mb-1">
                                      <span>Qta  Articolo</span>
                                      <span>Prezzo</span>
                                    </div>
                                    {/* Item 1 */}
                                    <div className="flex justify-between">
                                      <span>2x  Margherita</span>
                                      <span>€ 12.00</span>
                                    </div>

                                    {/* Item 2 with Variation */}
                                    <div className="flex justify-between mt-1">
                                      <span>1x  Coca Cola</span>
                                      <span>€ 3.00</span>
                                    </div>

                                    {/* Item 3 */}
                                    <div className="flex justify-between mt-1">
                                      <span>1x  Patatine Fritte</span>
                                      <span>€ 4.00</span>
                                    </div>
                                    <div className="text-[10px] text-gray-500 pl-4">
                                      - Salsa Maionese
                                    </div>

                                    {/* Item 4 */}
                                    <div className="flex justify-between mt-1">
                                      <span>3x  Coperto</span>
                                      <span>€ 6.00</span>
                                    </div>
                                  </div>
                                );
                              }

                              if (content.includes('[LINE]')) {
                                return <hr key={i} className="border-t-2 border-black my-2" />;
                              }

                              if (content.includes('[CUT]')) {
                                return <div key={i} className="border-b-4 border-dashed border-gray-300 my-4 text-center text-gray-300 text-xs">--- TAGLIO ---</div>;
                              }

                              return <div key={i} style={style}>{content}</div>;
                            }))
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Logo Upload Placeholder (Only for non-custom or if needed) */}
                {formData.receiptTemplate !== 'custom' && (
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Logo</label>
                    <div className="mt-2 border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center">
                      {formData.logoUrl ? (
                        <div className="flex flex-col items-center gap-4">
                          <img src={formData.logoUrl} alt="Logo" className="max-h-20" />
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, logoUrl: undefined })}
                            className="text-xs text-red-500 font-bold"
                          >
                            Rimuovi logo
                          </button>
                        </div>
                      ) : (
                        <>
                          <i className="fa-solid fa-image text-3xl text-gray-300 mb-2"></i>
                          <p className="text-sm text-gray-400">Trascina qui il logo o clicca per caricare</p>
                          <p className="text-xs text-gray-300 mt-1">PNG/JPG max 200x200px</p>
                        </>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* Tab: Coupon Management */}
          {activeTab === 'COUPONS' && (
            <CouponManager />
          )}

          {/* Tab: Appearance */}
          {activeTab === 'APPEARANCE' && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-palette text-xl"></i>
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-black text-gray-900">Aspetto & Grafica</h3>
                  <p className="text-xs text-gray-500">Personalizza i colori e il logo dell'applicazione</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* App Logo */}
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">URL Logo App</label>
                  <input
                    type="text"
                    placeholder="https://example.com/logo.png"
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-indigo-100 transition-all text-sm font-bold"
                    value={formData.appLogoUrl || ''}
                    onChange={e => setFormData({ ...formData, appLogoUrl: e.target.value })}
                  />
                  <p className="text-[10px] text-gray-400 mt-2 ml-1">Appare nella barra superiore (Header)</p>
                </div>

                {/* Primary Color */}
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Colore Primario</label>
                  <div className="flex items-center gap-4 mt-2">
                    <input
                      type="color"
                      className="w-12 h-12 rounded-xl cursor-pointer border-none bg-transparent"
                      value={formData.primaryColor || '#2563eb'}
                      onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                    />
                    <div className="flex-1">
                      <input
                        type="text"
                        className="w-full bg-gray-50 border-none rounded-2xl py-3 px-4 outline-none focus:ring-2 focus:ring-indigo-100 text-sm font-bold uppercase"
                        value={formData.primaryColor || '#2563eb'}
                        onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-10 pt-6 border-t border-gray-100 flex justify-end">
            <button
              type="submit"
              className="w-full md:w-auto bg-blue-600 text-white px-10 py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl hover:bg-blue-700 active:scale-95 transition-all"
            >
              Salva Configurazione
            </button>
          </div>
        </form>
      </div>

      {/* Edit Area Modal */}
      {editingArea && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-lg font-black mb-6">{editingArea.id ? 'Modifica Area' : 'Nuova Area di Stampa'}</h3>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase">Nome Area</label>
                <input
                  type="text"
                  placeholder="es. Cucina, Bar, Pizzeria"
                  className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 outline-none text-sm font-bold"
                  value={editingArea.name || ''}
                  onChange={e => setEditingArea({ ...editingArea, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase">Nome Stampante</label>
                <input
                  type="text"
                  placeholder="Epson TM-T20"
                  className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 outline-none text-sm font-bold"
                  value={editingArea.printerName || ''}
                  onChange={e => setEditingArea({ ...editingArea, printerName: e.target.value })}
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase">Indirizzo IP</label>
                <input
                  type="text"
                  placeholder="192.168.1.201"
                  className="w-full bg-gray-50 rounded-xl py-3 px-4 mt-1 outline-none text-sm font-bold"
                  value={editingArea.printerIp || ''}
                  onChange={e => setEditingArea({ ...editingArea, printerIp: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                {['58mm', '80mm'].map(size => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setEditingArea({ ...editingArea, paperWidth: size as any })}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold border-2 ${editingArea.paperWidth === size ? 'border-purple-500 bg-purple-50 text-purple-600' : 'border-gray-100 bg-gray-50'
                      }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl">
                <input
                  type="checkbox"
                  id="areaActive"
                  className="w-5 h-5 rounded text-purple-600"
                  checked={editingArea.isActive ?? true}
                  onChange={e => setEditingArea({ ...editingArea, isActive: e.target.checked })}
                />
                <label htmlFor="areaActive" className="text-sm font-bold">Area attiva</label>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setEditingArea(null)}
                className="flex-1 py-3 bg-gray-100 rounded-xl text-sm font-bold"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleSaveArea}
                className="flex-1 py-3 bg-purple-600 text-white rounded-xl text-sm font-bold"
              >
                Salva
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsView;
