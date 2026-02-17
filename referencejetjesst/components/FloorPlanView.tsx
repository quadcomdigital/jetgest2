
import React, { useState, useEffect, useRef } from 'react';
import { Table, TableStatus, Order } from '../types';

// Hardcoded for now, but would come from App state ideally if we lifted it up
const INITIAL_TABLES: Table[] = [
  { id: 't1', number: 1, status: 'LIBERO', x: 20, y: 20, capacity: 2 },
  { id: 't2', number: 2, status: 'LIBERO', x: 160, y: 20, capacity: 4 },
  { id: 't3', number: 3, status: 'LIBERO', x: 20, y: 160, capacity: 4 },
  { id: 't4', number: 4, status: 'LIBERO', x: 160, y: 160, capacity: 6 },
  { id: 't5', number: 5, status: 'LIBERO', x: 20, y: 300, capacity: 2 },
  { id: 't6', number: 6, status: 'LIBERO', x: 160, y: 300, capacity: 8 },
];

interface FloorPlanViewProps {
  onTableSelect?: (tableId: string, tableNumber: number) => void;
  orders: Order[];
}

const FloorPlanView: React.FC<FloorPlanViewProps> = ({ onTableSelect, orders }) => {
  const [tables, setTables] = useState<Table[]>(INITIAL_TABLES);
  const [isEditMode, setIsEditMode] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const getTableStatus = (tableId: string): TableStatus => {
     const activeOrder = orders.find(o => o.tableId === tableId && o.status !== 'COMPLETED');
     return activeOrder ? 'OCCUPATO' : 'LIBERO';
  };

  const getStatusColor = (status: TableStatus) => {
    switch (status) {
      case 'LIBERO': return 'bg-emerald-500 text-white border-emerald-600';
      case 'OCCUPATO': return 'bg-rose-500 text-white border-rose-600';
      default: return 'bg-gray-200 border-gray-300';
    }
  };

  const getStatusLabel = (status: TableStatus) => {
    switch (status) {
      case 'LIBERO': return 'Libero';
      case 'OCCUPATO': return 'Occupato';
      default: return '';
    }
  };

  const handleTableClick = (table: Table) => {
    if (isEditMode) return;
    if (onTableSelect) {
      onTableSelect(table.id, table.number);
    }
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent, id: string) => {
    if (!isEditMode) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const table = tables.find(t => t.id === id);
    if (table) {
      setDraggingId(id);
      setDragOffset({ x: clientX - table.x, y: clientY - table.y });
    }
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (draggingId && containerRef.current) {
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const rect = containerRef.current.getBoundingClientRect();
      let newX = clientX - dragOffset.x;
      let newY = clientY - dragOffset.y;
      
      const size = window.innerWidth < 768 ? 96 : 128;
      newX = Math.max(0, Math.min(newX, rect.width - size));
      newY = Math.max(0, Math.min(newY, rect.height - size));

      setTables(prev => prev.map(t => t.id === draggingId ? { ...t, x: newX, y: newY } : t));
    }
  };

  const handleEnd = () => setDraggingId(null);

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-4 md:p-8 bg-[#fafafa]">
      <header className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4 shrink-0">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-gray-900">Sala</h1>
          <p className="text-xs md:text-sm text-gray-500 font-medium">Seleziona un tavolo.</p>
        </div>
        
        {/* Toggle Mode: Visible only on Desktop */}
        <div className="hidden md:flex bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100 shrink-0 self-start md:self-auto w-full md:w-auto">
             <button 
               onClick={() => setIsEditMode(false)}
               className={`flex-1 md:flex-none px-6 py-3 md:py-2 rounded-xl text-xs md:text-[10px] font-black uppercase tracking-widest transition-all ${!isEditMode ? 'bg-[#2563eb] text-white shadow-md' : 'text-gray-400'}`}
             >
               Vista
             </button>
             <button 
               onClick={() => setIsEditMode(true)}
               className={`flex-1 md:flex-none px-6 py-3 md:py-2 rounded-xl text-xs md:text-[10px] font-black uppercase tracking-widest transition-all ${isEditMode ? 'bg-[#2563eb] text-white shadow-md' : 'text-gray-400'}`}
             >
               Modifica
             </button>
        </div>
      </header>

      {/* Legend */}
      <div className="flex gap-4 mb-6 px-2 overflow-x-auto no-scrollbar shrink-0">
        {['LIBERO', 'OCCUPATO'].map((status) => (
          <div key={status} className="flex items-center gap-2 shrink-0">
            <div className={`w-3 h-3 rounded-full ${getStatusColor(status as TableStatus).split(' ')[0]}`}></div>
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{getStatusLabel(status as TableStatus)}</span>
          </div>
        ))}
      </div>

      {/* MOBILE VIEW: Fixed Grid (Scrollable) */}
      <div className="md:hidden flex-1 overflow-y-auto pb-24 custom-scrollbar">
        <div className="grid grid-cols-2 gap-4">
           {tables.map(table => {
              const derivedStatus = getTableStatus(table.id);
              const activeOrder = derivedStatus === 'OCCUPATO' 
                ? orders.find(o => o.tableId === table.id && o.status !== 'COMPLETED') 
                : null;

              return (
                 <button
                    key={table.id}
                    onClick={() => handleTableClick(table)}
                    className={`relative p-6 rounded-[2rem] shadow-sm border-b-4 transition-all active:scale-95 flex flex-col items-center justify-center gap-2 h-40 ${getStatusColor(derivedStatus)}`}
                 >
                    <span className="text-4xl font-black">{table.number}</span>
                    <div className="flex items-center gap-1 opacity-80">
                      <i className="fa-solid fa-users text-xs"></i>
                      <span className="text-xs font-bold">{table.capacity}</span>
                    </div>
                    {activeOrder && (
                       <div className="mt-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full">
                          <span className="text-xs font-black">€{activeOrder.total.toFixed(2)}</span>
                       </div>
                    )}
                 </button>
              );
           })}
        </div>
      </div>

      {/* DESKTOP VIEW: Canvas Map (Draggable) */}
      <div 
        ref={containerRef}
        className={`hidden md:block flex-1 relative bg-white rounded-[40px] shadow-sm border-2 border-dashed border-gray-100 overflow-auto ${isEditMode ? 'cursor-move touch-none' : ''}`}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
      >
        <div className="min-w-[600px] min-h-[600px] w-full h-full relative p-10">
          {tables.map((table) => {
            const derivedStatus = getTableStatus(table.id);
            const activeOrder = derivedStatus === 'OCCUPATO' 
                ? orders.find(o => o.tableId === table.id && o.status !== 'COMPLETED') 
                : null;

            return (
              <div
                key={table.id}
                onMouseDown={(e) => handleStart(e, table.id)}
                onTouchStart={(e) => handleStart(e, table.id)}
                onClick={() => handleTableClick(table)}
                style={{ left: `${table.x}px`, top: `${table.y}px` }}
                className={`absolute w-32 h-32 rounded-[2.5rem] flex flex-col items-center justify-center transition-all duration-300 shadow-lg ${getStatusColor(derivedStatus)} ${isEditMode ? 'opacity-80 scale-105 border-2 border-dashed border-white' : 'hover:scale-105 active:scale-95 cursor-pointer'}`}
              >
                <span className="text-3xl font-black">{table.number}</span>
                <div className="flex items-center gap-1 mt-1 opacity-80">
                  <i className="fa-solid fa-users text-[10px]"></i>
                  <span className="text-[10px] font-bold">{table.capacity}</span>
                </div>
                
                {activeOrder && (
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-white px-3 py-1 rounded-full shadow-md whitespace-nowrap">
                     <span className="text-[10px] font-black uppercase tracking-wider text-gray-800">
                       €{activeOrder.total.toFixed(2)}
                     </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FloorPlanView;
