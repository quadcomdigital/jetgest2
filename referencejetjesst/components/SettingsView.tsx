
import React, { useState } from 'react';
import { PrinterConfig } from '../types';

interface SettingsViewProps {
  config: PrinterConfig;
  onSave: (config: PrinterConfig) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ config, onSave }) => {
  const [formData, setFormData] = useState<PrinterConfig>(config);
  const [activeTab, setActiveTab] = useState<'PRINTER' | 'GENERAL'>('PRINTER');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    alert('Impostazioni salvate con successo!');
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-4xl mx-auto">
        <header className="mb-6 md:mb-10">
          <h1 className="text-2xl md:text-3xl font-black text-gray-900">Impostazioni</h1>
          <p className="text-xs md:text-sm text-gray-500 font-medium">Configurazione hardware e preferenze sistema.</p>
        </header>

        {/* Mobile-friendly Segmented Control */}
        <div className="flex p-1 bg-gray-100 rounded-xl mb-6 md:mb-8">
          <button 
            type="button"
            onClick={() => setActiveTab('PRINTER')}
            className={`flex-1 py-3 rounded-lg text-xs md:text-sm font-bold uppercase tracking-widest transition-all ${
              activeTab === 'PRINTER' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Stampanti
          </button>
          <button 
             type="button"
             onClick={() => setActiveTab('GENERAL')}
             className={`flex-1 py-3 rounded-lg text-xs md:text-sm font-bold uppercase tracking-widest transition-all ${
              activeTab === 'GENERAL' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Generali
          </button>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-[32px] md:rounded-[40px] shadow-sm p-6 md:p-12 border border-gray-50">
          {activeTab === 'PRINTER' && (
            <div className="space-y-6 md:space-y-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-print text-xl"></i>
                </div>
                <div>
                  <h3 className="text-base md:text-lg font-black text-gray-900">Configurazione ESC/POS</h3>
                  <p className="text-xs text-gray-500">Stampante termica principale (Cassa)</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome Stampante</label>
                  <input 
                    type="text" 
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 transition-all text-sm font-bold"
                    value={formData.printerName}
                    onChange={e => setFormData({...formData, printerName: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Indirizzo IP</label>
                  <input 
                    type="text" 
                    placeholder="192.168.1.200"
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 transition-all text-sm font-bold"
                    value={formData.ipAddress}
                    onChange={e => setFormData({...formData, ipAddress: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Formato Carta</label>
                  <div className="flex gap-4 mt-2">
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, paperWidth: '58mm'})}
                      className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all border-2 ${formData.paperWidth === '58mm' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-transparent bg-gray-50 text-gray-500'}`}
                    >
                      58mm
                    </button>
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, paperWidth: '80mm'})}
                      className={`flex-1 py-4 rounded-2xl text-xs font-bold transition-all border-2 ${formData.paperWidth === '80mm' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-transparent bg-gray-50 text-gray-500'}`}
                    >
                      80mm
                    </button>
                  </div>
                </div>
                 <div className="flex items-center gap-4 mt-4 bg-gray-50 p-4 rounded-2xl">
                    <input 
                      type="checkbox" 
                      id="kitchen"
                      className="w-6 h-6 rounded-md text-blue-600 focus:ring-blue-500 border-gray-300 shrink-0"
                      checked={formData.autoPrintKitchen}
                      onChange={e => setFormData({...formData, autoPrintKitchen: e.target.checked})}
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
                    onChange={e => setFormData({...formData, headerText: e.target.value})}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Piè di pagina</label>
                  <input 
                    type="text" 
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 outline-none focus:ring-2 focus:ring-blue-100 transition-all text-sm font-bold"
                    value={formData.footerText}
                    onChange={e => setFormData({...formData, footerText: e.target.value})}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'GENERAL' && (
            <div className="text-center py-20 text-gray-400">
              <i className="fa-solid fa-screwdriver-wrench text-4xl mb-4"></i>
              <p>Altre impostazioni di sistema...</p>
            </div>
          )}

          <div className="mt-10 pt-6 border-t border-gray-100 flex justify-end">
            <button 
              type="submit"
              className="w-full md:w-auto bg-[#2563eb] text-white px-10 py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl hover:bg-blue-700 active:scale-95 transition-all"
            >
              Salva Configurazione
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SettingsView;
