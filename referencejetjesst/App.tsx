
import React, { useState } from 'react';
import OrderSidebar from './components/OrderSidebar';
import MenuDisplay from './components/MenuDisplay';
import Header from './components/Header';
import DashboardSidebar from './components/DashboardSidebar';
import BottomNav from './components/BottomNav';
import DashboardStats from './components/DashboardStats';
import InventoryView from './components/InventoryView';
import FloorPlanView from './components/FloorPlanView';
import MenuBuilderView from './components/MenuBuilderView';
import PublicMenuView from './components/PublicMenuView';
import LoginView from './components/LoginView';
import UserManagementView from './components/UserManagementView';
import SettingsView from './components/SettingsView';
import TakeawayView from './components/TakeawayView';
import CustomerListView from './components/CustomerListView';
import HistoryView from './components/HistoryView';
import { Product, CartItem, MenuSection, ViewType, User, UserRole, PrinterConfig, Order, Variation, Customer } from './types';
import { PRODUCTS as INITIAL_PRODUCTS, MOCK_USERS, MOCK_CUSTOMERS, INITIAL_CATEGORIES } from './constants';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>(ViewType.TAVOLI);
  
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<string[]>(INITIAL_CATEGORIES);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeSection, setActiveSection] = useState<string>('TUTTO');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // New State
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  const [activeTableNumber, setActiveTableNumber] = useState<number | null>(null);
  const [printerConfig, setPrinterConfig] = useState<PrinterConfig>({
    printerName: 'Epson TM-T20',
    ipAddress: '192.168.1.200',
    paperWidth: '80mm',
    headerText: 'SmartPOS Restaurant',
    footerText: 'Grazie e Arrivederci!',
    autoPrintKitchen: true
  });
  const [orders, setOrders] = useState<Order[]>([]);

  // --- Auth Handlers ---
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    if (user.role === UserRole.WAITER) {
      setCurrentView(ViewType.TAVOLI);
    } else {
      setCurrentView(ViewType.DASHBOARD);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView(ViewType.LOGIN);
    setCart([]);
    setActiveTableId(null);
  };

  // --- Table Logic ---
  const handleTableSelect = (tableId: string, tableNumber: number) => {
    setActiveTableId(tableId);
    setActiveTableNumber(tableNumber);
    setCurrentView(ViewType.ORDINI);
    
    // Check if there is an active (PENDING) order for this table
    const existingOrder = orders.find(o => o.tableId === tableId && o.status === 'PENDING');
    if (existingOrder) {
        // Load items from existing order to cart
        setCart([...existingOrder.items]);
    } else {
        setCart([]);
    }
  };

  // --- Cart & Checkout Logic ---
  const handleAddItem = (product: Product, variation?: Variation) => {
    setCart(prevCart => {
      // Create a unique ID for the cart item based on product ID, variation AND course
      const itemCourse = product.defaultCourse || 'ALTRO';
      
      const existing = prevCart.find(item => 
        item.id === product.id && 
        item.selectedVariation?.name === variation?.name &&
        item.course === itemCourse &&
        !item.isSentToKitchen // Cannot merge with items already sent
      );

      if (existing) {
        return prevCart.map(item => 
          (item.id === product.id && item.selectedVariation?.name === variation?.name && item.course === itemCourse && !item.isSentToKitchen)
          ? { ...item, quantity: item.quantity + 1 } 
          : item
        );
      }
      return [...prevCart, { 
        ...product, 
        quantity: 1, 
        selectedModifiers: product.modifiers || [],
        selectedVariation: variation,
        course: itemCourse,
        isSentToKitchen: false
      }];
    });
  };

  const handleUpdateItem = (id: string, updates: Partial<CartItem>, variationName?: string) => {
      setCart(prev => prev.map(item => {
          // If variationName provided, match specific variant
          if(variationName && item.selectedVariation?.name !== variationName) return item;
          if(item.id === id) return { ...item, ...updates };
          return item;
      }));
  };

  const handleRemoveItem = (id: string, variationName?: string) => {
    setCart(prevCart => {
      // Only find items not sent to kitchen or manage cancellations differently
      const existing = prevCart.find(item => item.id === id && item.selectedVariation?.name === variationName && !item.isSentToKitchen);
      
      if (!existing) return prevCart; // Can't remove sent items via simple click (needs void logic, simplified here)

      if (existing.quantity > 1) {
        return prevCart.map(item => 
          (item.id === id && item.selectedVariation?.name === variationName && !item.isSentToKitchen) 
          ? { ...item, quantity: item.quantity - 1 } : item
        );
      }
      return prevCart.filter(item => !(item.id === id && item.selectedVariation?.name === variationName && !item.isSentToKitchen));
    });
  };

  const handleSendToKitchen = (items: CartItem[], orderNotes: string, guests: number, customerName: string) => {
      // 1. Mark new items as sent
      const updatedCartItems = items.map(item => ({ ...item, isSentToKitchen: true }));
      setCart(updatedCartItems);

      // 2. Find existing pending order or create new
      const existingOrderIndex = orders.findIndex(o => 
          (activeTableId && o.tableId === activeTableId && o.status === 'PENDING')
      );

      const total = updatedCartItems.reduce((sum, item) => {
        const price = item.selectedVariation ? item.selectedVariation.price : item.price;
        return sum + (price * item.quantity);
      }, 0);

      const orderPayload: Order = {
          id: existingOrderIndex >= 0 ? orders[existingOrderIndex].id : Date.now().toString(),
          items: updatedCartItems,
          total: total,
          tableId: activeTableId || undefined,
          tableNumber: activeTableNumber || undefined,
          customerName: customerName,
          isTakeaway: !activeTableId,
          guests: guests,
          notes: orderNotes,
          createdAt: existingOrderIndex >= 0 ? orders[existingOrderIndex].createdAt : new Date(),
          updatedAt: new Date(),
          status: 'PENDING'
      };

      if(existingOrderIndex >= 0) {
          const newOrders = [...orders];
          newOrders[existingOrderIndex] = orderPayload;
          setOrders(newOrders);
      } else {
          setOrders(prev => [...prev, orderPayload]);
      }
      
      // Simulate Print
      console.log("Printing to kitchen:", items.filter(i => !i.isSentToKitchen)); // In real app, filter for actually new items before marking them
      alert("Comanda inviata in cucina!");
      
      // Do NOT clear cart, keep it visible for the table
      if (!activeTableId) {
          // If takeaway, maybe clear? No, keep logic consistent.
      }
  };

  const handleCheckout = (method: 'CASH' | 'CARD', orderDetails: { customerName: string; isTakeaway: boolean; guests: number, notes: string }) => {
    // 1. Calculate Total
    const total = cart.reduce((sum, item) => {
        const price = item.selectedVariation ? item.selectedVariation.price : item.price;
        return sum + (price * item.quantity);
    }, 0);

    // 2. Update Inventory (Deduct Stock)
    const updatedProducts = [...products];
    cart.forEach(cartItem => {
      // Only deduct if not already deducted? simplified: deduct all on close for now
      // Real POS deduxts on "Send to Kitchen". Here we stick to checkout for simplicity of prompt
      const productInDb = updatedProducts.find(p => p.id === cartItem.id);
      if (productInDb) {
        if (productInDb.bom && productInDb.bom.length > 0) {
          productInDb.bom.forEach(bomItem => {
            const ingredient = updatedProducts.find(p => p.id === bomItem.ingredientId);
            if (ingredient && ingredient.stock !== undefined) {
              ingredient.stock -= (bomItem.quantity * cartItem.quantity);
            }
          });
        } else {
          if (productInDb.stock !== undefined) {
            productInDb.stock -= cartItem.quantity;
          }
        }
      }
    });
    setProducts(updatedProducts);

    // 3. Finalize Order Object
    const existingOrderIndex = orders.findIndex(o => 
        (activeTableId && o.tableId === activeTableId && o.status === 'PENDING')
    );
    
    const finalOrder: Order = {
      id: existingOrderIndex >= 0 ? orders[existingOrderIndex].id : Date.now().toString(),
      items: cart.map(i => ({...i, isSentToKitchen: true})), // Ensure all marked sent
      total,
      paymentMethod: method,
      tableId: orderDetails.isTakeaway ? undefined : (activeTableId || undefined),
      tableNumber: orderDetails.isTakeaway ? undefined : (activeTableNumber || undefined),
      customerName: orderDetails.customerName,
      isTakeaway: orderDetails.isTakeaway,
      guests: orderDetails.guests,
      notes: orderDetails.notes,
      createdAt: existingOrderIndex >= 0 ? orders[existingOrderIndex].createdAt : new Date(),
      updatedAt: new Date(),
      status: orderDetails.isTakeaway ? 'READY' : 'COMPLETED' // Takeaway goes to ready, Table closes
    };

    // 4. Save/Update Order
    if(existingOrderIndex >= 0) {
        const newOrders = [...orders];
        newOrders[existingOrderIndex] = finalOrder;
        setOrders(newOrders);
    } else {
        setOrders(prev => [...prev, finalOrder]);
    }

    // 5. Cleanup
    setCart([]);
    setActiveTableId(null); 
    setActiveTableNumber(null);
    
    // Redirect based on type
    if (orderDetails.isTakeaway) {
        setCurrentView(ViewType.ASPORTI);
        alert(`Ordine Asporto salvato!`);
    } else {
        setCurrentView(ViewType.TAVOLI); 
        alert(`Conto chiuso per ${orderDetails.customerName}!`);
    }
  };

  const handleClearCart = () => setCart([]);

  // --- Menu Builder Handlers ---
  const handleAddProduct = (newProduct: Product) => {
    setProducts(prev => [...prev, newProduct]);
  };

  const handleUpdateProduct = (updatedProduct: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    setCart(prev => prev.filter(item => item.id !== id));
  };

  // --- Category Management ---
  const handleUpdateCategories = (newCategories: string[]) => {
    setCategories(newCategories);
  };

  // --- User Management ---
  const handleAddUser = (user: User) => setUsers(prev => [...prev, user]);
  const handleUpdateUser = (user: User) => setUsers(prev => prev.map(u => u.id === user.id ? user : u));
  const handleDeleteUser = (id: string) => setUsers(prev => prev.filter(u => u.id !== id));

  // --- Customer Management ---
  const handleAddCustomer = (c: Customer) => setCustomers(prev => [...prev, c]);
  const handleUpdateCustomer = (c: Customer) => setCustomers(prev => prev.map(cust => cust.id === c.id ? c : cust));

  // --- Takeaway Logic ---
  const handleUpdateOrderStatus = (orderId: string, status: 'READY' | 'COMPLETED') => {
     setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
  };

  const filteredProducts = products.filter(p => {
    const matchesSection = activeSection === 'TUTTO' || p.category === activeSection;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSection && matchesSearch;
  });

  const renderContent = () => {
    if (!currentUser) return <LoginView onLogin={handleLogin} onAddUser={handleAddUser} />;

    switch (currentView) {
      case ViewType.DASHBOARD:
        return (currentUser.role === UserRole.SUPER_ADMIN || currentUser.role === UserRole.SHOP_MANAGER) 
          ? <DashboardStats />
          : <div className="p-8 text-center text-gray-500">Accesso Negato</div>;
      
      case ViewType.INVENTARIO:
        return (currentUser.role === UserRole.SUPER_ADMIN || currentUser.role === UserRole.SHOP_MANAGER)
          ? <InventoryView 
              products={products} 
              categories={categories}
              onUpdateProduct={handleUpdateProduct} 
              onAddProduct={handleAddProduct} 
              onUpdateCategories={handleUpdateCategories}
            />
          : <div className="p-8 text-center text-gray-500">Accesso Negato</div>;
      
      case ViewType.ASPORTI:
          return <TakeawayView orders={orders} onUpdateStatus={handleUpdateOrderStatus} />;
      
      case ViewType.STORICO:
          return <HistoryView orders={orders} />;

      case ViewType.CLIENTI:
          return <CustomerListView customers={customers} onAddCustomer={handleAddCustomer} onUpdateCustomer={handleUpdateCustomer} />;

      case ViewType.TAVOLI:
        return <FloorPlanView onTableSelect={handleTableSelect} orders={orders} />;
      
      case ViewType.MENU_BUILDER:
        return (currentUser.role === UserRole.SUPER_ADMIN || currentUser.role === UserRole.SHOP_MANAGER)
          ? (
            <MenuBuilderView 
              products={products}
              categories={categories}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onPreviewPublic={() => setCurrentView(ViewType.PUBLIC_MENU)}
            />
          ) : <div className="p-8 text-center text-gray-500">Accesso Negato</div>;
      
      case ViewType.USER_MANAGEMENT:
        return currentUser.role === UserRole.SUPER_ADMIN
          ? <UserManagementView 
               users={users} 
               onAddUser={handleAddUser} 
               onUpdateUser={handleUpdateUser}
               onDeleteUser={handleDeleteUser} 
               currentUserId={currentUser.id} 
            />
          : <div className="p-8 text-center text-gray-500">Richiede Permessi Super Admin</div>;

      case ViewType.IMPOSTAZIONI:
          return (currentUser.role === UserRole.SUPER_ADMIN || currentUser.role === UserRole.SHOP_MANAGER)
          ? <SettingsView config={printerConfig} onSave={setPrinterConfig} />
          : <div className="p-8 text-center text-gray-500">Accesso Negato</div>;

      case ViewType.PUBLIC_MENU:
        return <PublicMenuView products={products} categories={categories} onBack={() => setCurrentView(ViewType.MENU_BUILDER)} />;
      
      case ViewType.ORDINI:
      default:
        return (
          <div className="flex-1 flex flex-col overflow-hidden relative">
            <div className="py-4 md:py-6 max-w-5xl mx-auto w-full px-4 md:px-8">
              <div className="relative group">
                <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#2563eb] transition-colors"></i>
                <input 
                  type="text" 
                  placeholder="Cerca prodotti..."
                  className="w-full bg-[#f3f4f6] border-none rounded-2xl py-3 md:py-4 pl-12 pr-4 text-gray-700 focus:ring-2 focus:ring-[#2563eb]/20 outline-none transition-all shadow-sm text-sm md:text-base"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <div className="flex-1 overflow-hidden px-4 md:px-8 pb-20 md:pb-8 flex flex-col lg:flex-row gap-6">
              <MenuDisplay 
                products={filteredProducts} 
                categories={categories}
                onAddItem={handleAddItem}
                activeSection={activeSection}
                setActiveSection={setActiveSection}
              />
              
              {/* Mobile Cart Toggle */}
              <div className="lg:hidden fixed bottom-24 right-6 z-40">
                <button 
                  onClick={() => setIsCartOpen(true)}
                  className="w-16 h-16 bg-[#2563eb] text-white rounded-full shadow-2xl flex items-center justify-center relative active:scale-95 transition-transform"
                >
                  <i className="fa-solid fa-basket-shopping text-xl"></i>
                  {cart.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-white">
                      {cart.reduce((a, b) => a + b.quantity, 0)}
                    </span>
                  )}
                </button>
              </div>

              {/* Cart Sidebar */}
              <div className={`
                fixed inset-0 z-50 lg:relative lg:inset-auto lg:z-0 lg:block lg:w-[420px] transition-transform duration-300
                ${isCartOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
              `}>
                <div className="absolute inset-0 bg-black/50 lg:hidden" onClick={() => setIsCartOpen(false)}></div>
                <div className="absolute right-0 top-0 h-full w-[85%] sm:w-[420px] lg:w-full bg-white lg:shadow-none shadow-2xl">
                  <OrderSidebar 
                    tableNumber={activeTableNumber}
                    onTableChange={(id, num) => {
                         setActiveTableId(id);
                         setActiveTableNumber(num);
                    }}
                    cartItems={cart}
                    customers={customers}
                    onRemoveItem={handleRemoveItem}
                    onUpdateItem={handleUpdateItem}
                    onClear={handleClearCart}
                    onClose={() => setIsCartOpen(false)}
                    onSendToKitchen={handleSendToKitchen}
                    onCheckout={handleCheckout}
                  />
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  if (!currentUser) {
    return <LoginView onLogin={handleLogin} onAddUser={handleAddUser} />;
  }

  return (
    <div className="flex flex-col lg:flex-row h-screen w-screen overflow-hidden bg-[#fafafa] text-gray-900 select-none">
      {currentView !== ViewType.PUBLIC_MENU && (
        <div className="hidden lg:block">
          <DashboardSidebar 
            activeView={currentView} 
            onViewChange={setCurrentView} 
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        </div>
      )}
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {currentView !== ViewType.PUBLIC_MENU && <Header currentUser={currentUser} onLogout={handleLogout} />}
        <div className="flex-1 overflow-hidden">
          {renderContent()}
        </div>
        {currentView !== ViewType.PUBLIC_MENU && (
          <div className="lg:hidden">
            <BottomNav 
              activeView={currentView} 
              onViewChange={setCurrentView} 
              currentUser={currentUser}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
