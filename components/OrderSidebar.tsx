
import React, { useState, useEffect, useRef } from 'react';
import { CartItem, Customer, CourseType } from '../types';
import { DiscountPanel } from './ui/DiscountPanel';
import { t } from '../src/lib/i18n';
import { t } from '../src/lib/i18n';

interface OrderSidebarProps {
   tableNumber: number | null;
   onTableChange: (tableId: string | null, tableNumber: number | null) => void;
   cartItems: CartItem[];
   customers: Customer[];
   onRemoveItem: (id: string, variationName?: string) => void; // Updated signature
   onUpdateItem: (id: string, updates: Partial<CartItem>, variationName?: string) => void; // New prop
   onClear: () => void;
   onClose?: () => void;
   onSendToKitchen: (items: CartItem[], orderNotes: string, guests: number, customerName: string, pickupTime?: string) => void;
   onCheckout: (method: 'CASH' | 'CARD', orderDetails: { customerName: string; isTakeaway: boolean; guests: number; notes: string; pickupTime?: string }) => void;
}

const COURSE_ORDER: CourseType[] = ['ANTIPASTI', 'PRIMI', 'SECONDI', 'CONTORNI', 'DESSERT', 'BEVANDE', 'ALTRO'];

const OrderSidebar: React.FC<OrderSidebarProps> = ({
   tableNumber,
   onTableChange,
   cartItems,
   customers,
   onRemoveItem,
   onUpdateItem,
   onClear,
   onClose,
   onSendToKitchen,
   onCheckout
}) => {
   const [showPaymentModal, setShowPaymentModal] = useState(false);
   const [activeNoteItem, setActiveNoteItem] = useState<{ id: string, variationName?: string, currentNote: string } | null>(null);
   const [orderNotes, setOrderNotes] = useState('');

   const [customerName, setCustomerName] = useState('');
   const [guests, setGuests] = useState<number>(2);
   const [isTakeaway, setIsTakeaway] = useState(false);
   const [pickupTime, setPickupTime] = useState<string>('');

   const [isAutocompleteOpen, setIsAutocompleteOpen] = useState(false);
   const wrapperRef = useRef<HTMLDivElement>(null);
   const [discount, setDiscount] = useState<{ type: string | null; value: number; amount: number; couponCode?: string }>({ type: null, value: 0, amount: 0 });

   // Generate default pickup time (+30 min from now)
   const generateDefaultPickupTime = () => {
      const now = new Date();
      now.setMinutes(now.getMinutes() + 30);
      return now.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:MM
   };

   useEffect(() => {
      if (tableNumber === null) {
         setIsTakeaway(true);
         if (!pickupTime) setPickupTime(generateDefaultPickupTime());
      } else {
         setIsTakeaway(false);
         setPickupTime('');
      }
   }, [tableNumber]);

   useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
         if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
            setIsAutocompleteOpen(false);
         }
      }
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
   }, [wrapperRef]);

   const subtotal = cartItems.reduce((sum, item) => {
      const price = item.selectedVariation ? item.selectedVariation.price : item.price;
      return sum + (price * item.quantity);
   }, 0);

   const finalTotal = Math.max(0, subtotal - discount.amount);

   const newItemsCount = cartItems.filter(i => !i.isSentToKitchen).length;
   const hasItems = cartItems.length > 0;

   const handlePay = (method: 'CASH' | 'CARD') => {
      onCheckout(method, {
         customerName: customerName || (isTakeaway ? t('takeaway.customer') : `Tavolo ${tableNumber}`),
         isTakeaway,
         guests,
         notes: orderNotes,
         pickupTime: isTakeaway ? pickupTime : undefined
      });
      setShowPaymentModal(false);
      setCustomerName('');
      setGuests(2);
      setOrderNotes('');
      setPickupTime('');
   };

   const handleKitchen = () => {
      onSendToKitchen(
         cartItems,
         orderNotes,
         guests,
         customerName || (isTakeaway ? t('takeaway.customer') : `Tavolo ${tableNumber}`),
         isTakeaway ? pickupTime : undefined
      );
   };

   const filteredCustomers = customerName
      ? customers.filter(c => c.name.toLowerCase().includes(customerName.toLowerCase()))
      : [];

   const handleSelectCustomer = (name: string) => {
      setCustomerName(name);
      setIsAutocompleteOpen(false);
   };

   const saveItemNote = (note: string) => {
      if (activeNoteItem) {
         onUpdateItem(activeNoteItem.id, { notes: note }, activeNoteItem.variationName);
         setActiveNoteItem(null);
      }
   };

   const groupedItems = cartItems.reduce((acc, item) => {
      const course = item.course || 'ALTRO';
      if (!acc[course]) acc[course] = [];
      acc[course].push(item);
      return acc;
   }, {} as Record<string, CartItem[]>);

   return (
      <>
         <div className="w-full h-full flex flex-col bg-white border-l border-gray-100 lg:shadow-2xl z-20">

            {/* Header Compact */}
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col gap-3 shrink-0">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                     {onClose && (
                        <button onClick={onClose} className="lg:hidden w-8 h-8 flex items-center justify-center bg-white rounded-full text-gray-500 shadow-sm">
                           <i className="fa-solid fa-chevron-left"></i>
                        </button>
                     )}
                     <h2 className="text-sm font-black text-gray-900 uppercase tracking-wide">
                        {isTakeaway ? t('takeaway.title') : `Tavolo ${tableNumber || '?'}`}
                     </h2>
                  </div>
                  <div
                     onClick={() => {
                        if (!isTakeaway) {
                           setIsTakeaway(true);
                           onTableChange(null, null);
                        } else {
                           setIsTakeaway(false);
                           onTableChange('t1', 1);
                        }
                     }}
                     className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest cursor-pointer transition-colors ${isTakeaway ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}
                  >
                     {isTakeaway ? t('takeaway.title') : t('tables.title')}
                  </div>
               </div>

               <div className="flex gap-2">
                  {!isTakeaway ? (
                     <>
                        <div className="flex-1 bg-white p-2 rounded-xl border border-gray-200">
                           <label className="text-[9px] font-bold text-gray-400 block">Tavolo</label>
                           <select
                              value={tableNumber || ''}
                              onChange={(e) => onTableChange(`t${e.target.value}`, parseInt(e.target.value))}
                              className="w-full bg-transparent font-black text-gray-900 outline-none text-sm"
                           >
                              {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}</option>)}
                           </select>
                        </div>
                        <div className="w-20 bg-white p-2 rounded-xl border border-gray-200">
                           <label className="text-[9px] font-bold text-gray-400 block">Coperti</label>
                           <input
                              type="number"
                              min="1"
                              value={guests}
                              onChange={(e) => setGuests(parseInt(e.target.value))}
                              className="w-full bg-transparent font-black text-gray-900 outline-none text-sm"
                           />
                        </div>
                     </>
                  ) : (
                     <div className="flex-1 bg-white p-2 rounded-xl border border-gray-200 relative" ref={wrapperRef}>
                        <label className="text-[9px] font-bold text-gray-400 block">Cliente</label>
                        <input
                           type="text"
                           placeholder="Nome..."
                           value={customerName}
                           onFocus={() => setIsAutocompleteOpen(true)}
                           onChange={(e) => {
                              setCustomerName(e.target.value);
                              setIsAutocompleteOpen(true);
                           }}
                           className="w-full bg-transparent font-black text-gray-900 outline-none text-sm"
                        />
                        {isAutocompleteOpen && filteredCustomers.length > 0 && (
                           <div className="absolute top-full left-0 right-0 bg-white border border-gray-100 rounded-xl shadow-lg mt-2 z-50 max-h-48 overflow-y-auto">
                              {filteredCustomers.map(c => (
                                 <button
                                    key={c.id}
                                    onClick={() => handleSelectCustomer(c.name)}
                                    className="w-full text-left px-4 py-3 hover:bg-gray-50 text-sm font-bold border-b border-gray-50 last:border-0"
                                 >
                                    {c.name}
                                 </button>
                              ))}
                           </div>
                        )}
                     </div>
                  )}
               </div>

               {/* Pickup Time for Takeaway */}
               {isTakeaway && (
                  <div className="bg-orange-50 p-3 rounded-2xl border border-orange-100 mt-2">
                     <label className="text-[9px] font-bold text-orange-600 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                        <i className="fa-solid fa-clock"></i>
                        Orario Ritiro Previsto
                     </label>
                     <input
                        type="datetime-local"
                        className="w-full bg-white rounded-xl py-2 px-3 text-sm font-bold outline-none border border-orange-200 focus:border-orange-400 transition-colors"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        min={new Date().toISOString().slice(0, 16)}
                     />
                     <p className="text-[9px] text-orange-500 mt-1.5">
                        {t('takeaway.pickupTimeHelp')}
                     </p>
                  </div>
               )}
            </div>

            {/* Compact Cart Items - Scrollbar hidden on mobile */}
            <div className="flex-1 overflow-y-auto no-scrollbar md:custom-scrollbar px-3 py-2 bg-gray-50/30">
               {cartItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full opacity-30 text-center">
                     <i className="fa-solid fa-plate-wheat text-4xl mb-2"></i>
                     <p className="text-xs font-bold uppercase">Nessun ordine</p>
                  </div>
               ) : (
                  COURSE_ORDER.map(course => {
                     const items = groupedItems[course];
                     if (!items || items.length === 0) return null;

                     return (
                        <div key={course} className="mb-4">
                           <div className="sticky top-0 bg-[#fafafa]/95 backdrop-blur z-10 py-1 mb-1 border-b border-gray-100">
                              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest pl-1">{course}</span>
                           </div>

                           <div className="space-y-1">
                              {items.map((item, index) => {
                                 const price = item.selectedVariation ? item.selectedVariation.price : item.price;
                                 const variationName = item.selectedVariation?.name;
                                 const isSent = item.isSentToKitchen;

                                 return (
                                    <div
                                       key={`${item.id}-${index}-${course}`}
                                       className={`flex flex-col p-2 rounded-xl border transition-all ${isSent ? 'bg-gray-100 border-gray-200' : 'bg-white border-gray-200 shadow-sm'
                                          }`}
                                    >
                                       <div className="flex items-start gap-2">
                                          {/* Quantity */}
                                          <div className="flex flex-col items-center justify-center w-6 pt-1">
                                             <span className={`text-sm font-black ${isSent ? 'text-gray-500' : 'text-blue-600'}`}>{item.quantity}x</span>
                                          </div>

                                          {/* Main Info */}
                                          <div className="flex-1 min-w-0">
                                             <div className="flex justify-between items-start">
                                                <span className={`text-xs font-bold truncate ${isSent ? 'text-gray-600' : 'text-gray-900'}`}>
                                                   {item.name}
                                                   {variationName && <span className="text-blue-500 ml-1">({variationName})</span>}
                                                </span>
                                                <span className={`text-xs font-black ml-2 ${isSent ? 'text-gray-500' : 'text-gray-900'}`}>
                                                   €{(price * item.quantity).toFixed(2)}
                                                </span>
                                             </div>

                                             {/* Sub-row: Course Selector & Actions */}
                                             <div className="flex items-center justify-between mt-1">
                                                <div className="flex items-center gap-2">
                                                   {/* Course Dropdown */}
                                                   <div className="relative">
                                                      <select
                                                         disabled={isSent}
                                                         value={item.course}
                                                         onChange={(e) => onUpdateItem(item.id, { course: e.target.value as CourseType }, variationName)}
                                                         className={`appearance-none bg-transparent text-[9px] font-bold uppercase outline-none py-0.5 pr-3 ${isSent ? 'text-gray-400' : 'text-gray-500 hover:text-blue-600'}`}
                                                      >
                                                         {COURSE_ORDER.map(c => <option key={c} value={c}>{c}</option>)}
                                                      </select>
                                                      {!isSent && <i className="fa-solid fa-caret-down absolute right-0 top-1/2 -translate-y-1/2 text-[8px] text-gray-300 pointer-events-none"></i>}
                                                   </div>

                                                   {/* Note Button */}
                                                   <button
                                                      onClick={() => setActiveNoteItem({ id: item.id, variationName, currentNote: item.notes || '' })}
                                                      className={`text-[10px] flex items-center gap-1 ${item.notes ? 'text-amber-500' : 'text-gray-300 hover:text-gray-500'}`}
                                                   >
                                                      <i className="fa-solid fa-pen"></i>
                                                      {item.notes && <span className="max-w-[80px] truncate">{item.notes}</span>}
                                                   </button>
                                                </div>

                                                {/* Remove / Sent Status */}
                                                {isSent ? (
                                                   <i className="fa-solid fa-check text-green-500 text-xs" title={t('kitchen.sent')}></i>
                                                ) : (
                                                   <button
                                                      onClick={() => onRemoveItem(item.id, variationName)}
                                                      className="w-5 h-5 flex items-center justify-center rounded-full text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                                                   >
                                                      <i className="fa-solid fa-xmark text-xs"></i>
                                                   </button>
                                                )}
                                             </div>
                                          </div>
                                       </div>
                                    </div>
                                 );
                              })}
                           </div>
                        </div>
                     );
                  })
               )}
            </div>

            {/* Global Notes & Footer */}
            <div className="bg-white border-t border-gray-100 p-4 shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
               <div className="mb-3">
                  <div className="flex items-center gap-2 mb-1">
                     <i className="fa-regular fa-comment text-gray-400 text-xs"></i>
                     <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Note Ordine</span>
                  </div>
                  <input
                     type="text"
                     placeholder="Allergie, tavolo vip, ecc..."
                     className="w-full bg-gray-50 border-none rounded-xl py-2 px-3 text-xs font-medium outline-none focus:ring-1 focus:ring-blue-200"
                     value={orderNotes}
                     onChange={(e) => setOrderNotes(e.target.value)}
                  />
               </div>

               {/* Discount Panel */}
               <DiscountPanel subtotal={subtotal} onDiscountChange={setDiscount} />

               {/* Totals */}
               <div className="mb-4">
                  {discount.amount > 0 && (
                     <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Subtotale</span>
                        <span>€{subtotal.toFixed(2)}</span>
                     </div>
                  )}
                  {discount.amount > 0 && (
                     <div className="flex justify-between text-xs text-green-600 font-bold mb-1">
                        <span>Sconto {discount.type === 'PERCENTAGE' ? `(${discount.value}%)` : ''}</span>
                        <span>-€{discount.amount.toFixed(2)}</span>
                     </div>
                  )}
                  <div className="flex justify-between items-end">
                     <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Totale</span>
                     <span className="text-2xl font-black text-gray-900">€{finalTotal.toFixed(2)}</span>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-3">
                  <button
                     disabled={!newItemsCount}
                     onClick={handleKitchen}
                     className="flex flex-col items-center justify-center bg-gray-800 disabled:opacity-50 disabled:bg-gray-200 disabled:text-gray-400 text-white py-3 rounded-2xl transition-all active:scale-[0.98]"
                  >
                     <span className="text-[10px] font-black uppercase tracking-widest mb-0.5">{t('kitchen.send')}</span>
                     {newItemsCount > 0 && <span className="text-[9px] bg-red-500 px-1.5 rounded-full text-white">{newItemsCount} nuovi</span>}
                  </button>

                  <button
                     disabled={!hasItems}
                     onClick={() => setShowPaymentModal(true)}
                     className="bg-blue-600 disabled:opacity-50 text-white py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-200 transition-all active:scale-[0.98]"
                  >
                     Paga / Chiudi
                  </button>
               </div>
            </div>
         </div>

         {/* Item Note Modal */}
         {activeNoteItem && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-[2px]">
               <div className="bg-white rounded-2xl p-4 w-full max-w-xs shadow-xl animate-in zoom-in-95">
                  <h3 className="text-sm font-black mb-2">Note Prodotto</h3>
                  <textarea
                     autoFocus
                     rows={3}
                     className="w-full bg-gray-50 rounded-xl p-3 text-sm mb-3 outline-none resize-none"
                     value={activeNoteItem.currentNote}
                     onChange={(e) => setActiveNoteItem({ ...activeNoteItem, currentNote: e.target.value })}
                  ></textarea>
                  <div className="flex gap-2">
                     <button onClick={() => setActiveNoteItem(null)} className="flex-1 py-2 rounded-xl bg-gray-100 text-xs font-bold">{t('buttons.cancel')}</button>
                     <button onClick={() => saveItemNote(activeNoteItem.currentNote)} className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{t('buttons.save')}</button>
                  </div>
               </div>
            </div>
         )}

         {/* Payment Modal */}
         {showPaymentModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
               <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowPaymentModal(false)}></div>
               <div className="bg-white w-full max-w-sm rounded-[32px] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-200">
                  <div className="p-8 text-center">
                     <h3 className="text-xl font-black text-gray-900 mb-2">Chiudi Conto</h3>
                     <p className="text-sm text-gray-500 font-medium mb-6">Totale da pagare: <span className="text-black font-bold">€{finalTotal.toFixed(2)}</span></p>

                     <div className="grid grid-cols-2 gap-4 mb-4">
                        <button
                           onClick={() => handlePay('CASH')}
                           className="flex flex-col items-center justify-center p-6 bg-green-50 text-green-600 rounded-3xl hover:bg-green-100 transition-colors gap-2"
                        >
                           <i className="fa-solid fa-money-bill-wave text-2xl"></i>
                           <span className="text-xs font-black uppercase tracking-widest">Contanti</span>
                        </button>
                        <button
                           onClick={() => handlePay('CARD')}
                           className="flex flex-col items-center justify-center p-6 bg-blue-50 text-blue-600 rounded-3xl hover:bg-blue-100 transition-colors gap-2"
                        >
                           <i className="fa-solid fa-credit-card text-2xl"></i>
                           <span className="text-xs font-black uppercase tracking-widest">Carta</span>
                        </button>
                     </div>
                     <button
                        onClick={() => setShowPaymentModal(false)}
                        className="text-gray-400 font-bold text-xs uppercase tracking-widest hover:text-gray-600"
                     >
                        {t('buttons.cancel')}
                     </button>
                  </div>
               </div>
            </div>
         )}
      </>
   );
};

export default OrderSidebar;
