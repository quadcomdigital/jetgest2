
export interface Variation {
  name: string;
  price: number;
}

export interface BOMItem {
  ingredientId: string;
  quantity: number;
}

export type CourseType = 'ANTIPASTI' | 'PRIMI' | 'SECONDI' | 'CONTORNI' | 'DESSERT' | 'BEVANDE' | 'ALTRO';

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  defaultCourse?: CourseType; // Default course for logical grouping
  unit?: string; // e.g., "AL KG", "PEZZO"
  image?: string;
  color?: string;
  modifiers?: string[];
  variations?: Variation[]; // Support for size/variants
  bom?: BOMItem[]; // New: Bill of Materials / Recipe
  stock?: number;
  isAvailable?: boolean;
}

export interface CartItem extends Product {
  cartItemId: string; // Unique ID for this cart entry
  orderItemId?: string; // Sync with DB
  quantity: number;
  course: CourseType; // The specific course assigned in the order
  selectedModifiers: string[];
  selectedVariation?: Variation;
  notes?: string; // Product specific notes
  isSentToKitchen?: boolean; // Track if item has been printed/sent
  isReadyToServe?: boolean; // Track if item is ready to serve
  readyAt?: Date; // When item was marked ready
}

export interface Category {
  id: string;
  name: string;
}

// Deprecated for dynamic logic, but kept for type compatibility if needed initially
export enum MenuSection {
  TUTTO = 'TUTTO',
  DISPENSA = 'DISPENSA',
  FRUTTA = 'FRUTTA',
  VERDURA = 'VERDURA',
  VINI = 'VINI'
}

export enum ViewType {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  ORDINI = 'ORDINI',
  STORICO = 'STORICO', // New: Order History
  ASPORTI = 'ASPORTI',
  CUCINA = 'CUCINA', // New: Kitchen View
  CLIENTI = 'CLIENTI',
  INVENTARIO = 'INVENTARIO',
  TAVOLI = 'TAVOLI',
  MENU_BUILDER = 'MENU_BUILDER',
  IMPOSTAZIONI = 'IMPOSTAZIONI',
  PUBLIC_MENU = 'PUBLIC_MENU',
  USER_MANAGEMENT = 'USER_MANAGEMENT',
  CASSA = 'CASSA'
}

export type TableStatus = 'LIBERO' | 'OCCUPATO' | 'CONTO' | 'PULIRE' | 'RISERVATO';

export interface Table {
  id: string;
  number: number;
  status: TableStatus;
  x: number;
  y: number;
  capacity: number;
  seatedAt?: Date;
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  SHOP_MANAGER = 'SHOP_MANAGER',
  WAITER = 'WAITER',
  KITCHEN = 'KITCHEN'
}

export interface User {
  id: string;
  name: string;
  pin: string; // Simple PIN for POS access
  role: UserRole;
  avatar?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string; // New: Address field
  notes?: string;
  totalSpent: number;
  lastVisit?: Date;
}

export interface Order {
  id: string;
  tableId?: string;
  tableNumber?: number;
  customerName?: string;
  isTakeaway: boolean;
  pickupTime?: Date; // Pickup time for takeaway orders
  guests?: number;
  items: CartItem[];
  total: number;
  paymentMethod?: 'CASH' | 'CARD'; // Optional until checkout
  notes?: string; // General order notes
  createdAt: Date;
  updatedAt?: Date;
  status: 'PENDING' | 'READY' | 'COMPLETED' | 'REFUNDED' | 'AWAITING_PAYMENT';
}

export interface PrinterConfig {
  printerName: string;
  ipAddress: string;
  paperWidth: '58mm' | '80mm';
  headerText: string;
  footerText: string;
  autoPrintKitchen: boolean;
  // Receipt settings
  logoUrl?: string;
  receiptTemplate: 'standard' | 'compact' | 'detailed' | 'custom';
  receiptFontSize: 'small' | 'normal' | 'large';
  showSubtotals: boolean;
  showItemNotes: boolean;
  customReceiptTemplate?: string;
}

export interface PrintArea {
  id: string;
  name: string;
  printerName: string;
  printerIp: string;
  paperWidth: '58mm' | '80mm';
  isActive: boolean;
  sortOrder: number;
  _count?: { products: number };
}

export interface PrintLog {
  id: string;
  orderId: string;
  type: 'KITCHEN' | 'RECEIPT' | 'SPLIT';
  areaName?: string;
  content: string;
  printedAt: Date;
}
