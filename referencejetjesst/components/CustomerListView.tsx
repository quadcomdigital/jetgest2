
import React, { useState } from 'react';
import { Customer } from '../types';

interface CustomerListViewProps {
  customers: Customer[];
  onAddCustomer: (c: Customer) => void;
  onUpdateCustomer: (c: Customer) => void;
}

const CustomerListView: React.FC<CustomerListViewProps> = ({ customers, onAddCustomer, onUpdateCustomer }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [formData, setFormData] = useState<Partial<Customer>>({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  });

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.phone?.includes(searchQuery)
  );

  const openAdd = () => {
    setEditingCustomer(null);
    setFormData({ name: '', phone: '', email: '', address: '', notes: '' });
    setIsModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditingCustomer(c);
    setFormData({ 
      name: c.name, 
      phone: c.phone || '', 
      email: c.email || '', 
      address: c.address || '',
      notes: c.notes || '' 
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const customerData: Customer = {
      id: editingCustomer ? editingCustomer.id : Date.now().toString(),
      name: formData.name || 'Cliente senza nome',
      phone: formData.phone,
      email: formData.email,
      address: formData.address,
      notes: formData.notes,
      totalSpent: editingCustomer ? editingCustomer.totalSpent : 0,
      lastVisit: editingCustomer ? editingCustomer.lastVisit : new Date(),
    };

    if (editingCustomer) {
      onUpdateCustomer(customerData);
    } else {
      onAddCustomer(customerData);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-10 gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900">Clienti</h1>
            <p className="text-xs md:text-sm text-gray-500 font-medium">Gestione anagrafica e storico.</p>
          </div>
          <div className="flex gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input 
                type="text" 
                placeholder="Cerca cliente..."
                className="w-full bg-white border border-gray-100 rounded-2xl py-3 pl-12 pr-4 text-sm font-bold outline-none focus:border-blue-500 transition-colors"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button 
              onClick={openAdd}
              className="bg-[#2563eb] text-white px-6 py-3 md:px-8 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors active:scale-95"
            >
              <i className="fa-solid fa-plus"></i> Nuovo
            </button>
          </div>
        </header>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-4 md:hidden pb-20">
          {filteredCustomers.map((customer) => (
            <div key={customer.id} onClick={() => openEdit(customer)} className="bg-white p-5 rounded-[24px] shadow-sm border border-gray-50 flex flex-col gap-2">
               <div className="flex justify-between items-start">
                 <h3 className="font-black text-gray-900 text-lg">{customer.name}</h3>
                 <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-lg text-[10px] font-bold">€{customer.totalSpent.toFixed(2)}</span>
               </div>
               <div className="text-sm text-gray-500 space-y-1">
                 {customer.phone && <p><i className="fa-solid fa-phone w-5 text-gray-300"></i> {customer.phone}</p>}
                 {customer.address && <p><i className="fa-solid fa-location-dot w-5 text-gray-300"></i> {customer.address}</p>}
               </div>
               {customer.notes && (
                 <div className="mt-2 bg-yellow-50 p-2 rounded-xl text-xs text-yellow-700 font-medium border border-yellow-100">
                    <i className="fa-solid fa-note-sticky mr-1"></i> {customer.notes}
                 </div>
               )}
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block bg-white rounded-[40px] shadow-sm overflow-hidden border border-gray-50">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 bg-gray-50/50">
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Nome</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Contatti</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Indirizzo</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Spesa Tot.</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Ultima Visita</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-8 py-5 font-bold text-gray-900">{customer.name}</td>
                  <td className="px-8 py-5">
                    <div className="flex flex-col text-sm text-gray-600">
                      {customer.phone && <span>{customer.phone}</span>}
                      {customer.email && <span className="text-xs text-gray-400">{customer.email}</span>}
                    </div>
                  </td>
                  <td className="px-8 py-5 text-sm text-gray-500">
                     {customer.address || '-'}
                  </td>
                  <td className="px-8 py-5 text-right font-black text-gray-900">€{customer.totalSpent.toFixed(2)}</td>
                  <td className="px-8 py-5 text-right text-xs font-bold text-gray-500">
                    {customer.lastVisit ? customer.lastVisit.toLocaleDateString() : '-'}
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button 
                      onClick={() => openEdit(customer)}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:text-[#2563eb] hover:bg-blue-50 transition-all ml-auto"
                    >
                      <i className="fa-solid fa-pen-to-square"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white w-full max-w-lg rounded-[40px] shadow-2xl relative z-10 p-8 md:p-10 animate-in zoom-in-95 duration-200 overflow-y-auto max-h-[90vh]">
            <h2 className="text-2xl font-black text-gray-900 mb-8">
              {editingCustomer ? 'Modifica Cliente' : 'Nuovo Cliente'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome e Cognome</label>
                <input 
                  type="text" 
                  className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="Opzionale"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Telefono</label>
                  <input 
                    type="tel" 
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                    placeholder="Opzionale"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Email</label>
                  <input 
                    type="email" 
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                    value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                    placeholder="Opzionale"
                  />
                </div>
              </div>
              <div>
                 <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Indirizzo</label>
                 <input 
                    type="text" 
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                    value={formData.address}
                    onChange={e => setFormData({...formData, address: e.target.value})}
                    placeholder="Opzionale"
                  />
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Note (Allergie, Pref.)</label>
                <textarea 
                  rows={3}
                  className="w-full bg-gray-50 border-none rounded-2xl py-4 px-6 mt-2 focus:ring-2 focus:ring-blue-100 outline-none transition-all resize-none"
                  value={formData.notes}
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                  placeholder="Opzionale"
                />
              </div>
              
              <button 
                type="submit"
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all mt-4"
              >
                Salva
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerListView;
