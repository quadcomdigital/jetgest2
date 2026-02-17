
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
  quantity: number;
  course: CourseType; // The specific course assigned in the order
  selectedModifiers: string[];
  selectedVariation?: Variation; 
  notes?: string; // Product specific notes
  isSentToKitchen?: boolean; // Track if item has been printed/sent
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
  CLIENTI = 'CLIENTI',
  INVENTARIO = 'INVENTARIO',
  TAVOLI = 'TAVOLI',
  MENU_BUILDER = 'MENU_BUILDER',
  IMPOSTAZIONI = 'IMPOSTAZIONI',
  PUBLIC_MENU = 'PUBLIC_MENU',
  USER_MANAGEMENT = 'USER_MANAGEMENT'
}

export type TableStatus = 'LIBERO' | 'OCCUPATO' | 'CONTO' | 'PULIRE';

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
  WAITER = 'WAITER'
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
  guests?: number;
  items: CartItem[];
  total: number;
  paymentMethod?: 'CASH' | 'CARD'; // Optional until checkout
  notes?: string; // General order notes
  createdAt: Date;
  updatedAt?: Date;
  status: 'PENDING' | 'READY' | 'COMPLETED' | 'REFUNDED';
}

export interface PrinterConfig {
  printerName: string;
  ipAddress: string;
  paperWidth: '58mm' | '80mm';
  headerText: string;
  footerText: string;
  autoPrintKitchen: boolean;
}
