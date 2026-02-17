/**
 * Backend TypeScript type definitions
 * Production-ready type safety for route handlers
 */

// Order Item Input (from request body)
export interface OrderItemInput {
  productId: string
  quantity: number
  course?: string
  selectedModifiers?: string[]
  variationName?: string
  variationPrice?: number
  price?: number
  notes?: string
  isSentToKitchen?: boolean
}

// Verified Order Item (after product lookup)
export interface VerifiedOrderItem {
  productId: string
  quantity: number
  course?: string
  selectedModifiers?: string[]
  variationName?: string
  variationPrice?: number
  price: number
  notes?: string
  isSentToKitchen?: boolean
}

// Create Order Request Body
export interface CreateOrderBody {
  tableId?: string
  tableNumber?: number
  customerName?: string
  customerId?: string
  isTakeaway?: boolean
  pickupTime?: string | Date | null
  guests?: number
  items: OrderItemInput[]
  total?: number
  paymentMethod?: 'CASH' | 'CARD'
  notes?: string
  status?: string
  createdBy?: string
}

// Update Order Request Body
export interface UpdateOrderBody {
  status?: string
  total?: number
  notes?: string
  paymentMethod?: 'CASH' | 'CARD'
  pickupTime?: string | Date | null
  updatedAt?: string | Date
}

// Receipt Template Data
export interface ReceiptTemplateData {
  restaurantName?: string
  address?: string
  phone?: string
  vat?: string
  orderNumber?: string
  tableNumber?: string | number
  customerName?: string
  date?: string
  time?: string
  items?: ReceiptItem[]
  subtotal?: number
  discount?: number
  total?: number
  paymentMethod?: string
  headerText?: string
  footerText?: string
}

export interface ReceiptItem {
  name: string
  quantity: number
  price: number
  total: number
  variation?: string
  modifiers?: string[]
  notes?: string
}

// Analytics Types
export interface AnalyticsOrderItem {
  product: {
    name: string
    category?: {
      name: string
    }
  }
  quantity: number
  price: number
}

export interface TopProductData {
  productId: string
  productName: string
  quantity: number
  revenue: number
}

export interface TopCategoryData {
  category: string
  revenue: number
}

// Ingredient Stock Operations
export interface StockMovementInput {
  ingredientId: string
  quantity: number
  type: 'LOAD' | 'UNLOAD' | 'ORDER' | 'ADJUSTMENT'
  reason?: string
  createdBy?: string
}

// Prisma Transaction Type
export type PrismaTransaction = any

// Settings with proper types
export interface Settings {
  id?: string
  restaurantName?: string
  address?: string
  phone?: string
  email?: string
  vat?: string
  currency?: string
  timezone?: string
  language?: string
  primaryColor?: string
  logoUrl?: string
  headerText?: string
  footerText?: string
  enableKitchenPrint?: boolean
  enableReceiptPrint?: boolean
  printerIp?: string
  printerName?: string
  kitchenPrinterIp?: string
  kitchenPrinterName?: string
  taxRate?: number
  serviceCharge?: number
}

// Middleware context types (Elysia-compatible)
export interface AuthContext {
  user: {
    id: string
    name: string
    role: string
    avatar?: string
    active: boolean
    createdAt: Date
    updatedAt: Date
  } | null
  set: {
    status: (code: number) => void
    body?: any
  }
}

export interface ValidationContext {
  body: unknown
  set: {
    status: (code: number) => void
    body?: any
  }
}

export interface QueryContext {
  query: Record<string, string>
  set: {
    status: (code: number) => void
    body?: any
  }
}

// Print area configuration
export interface PrintArea {
  id: string
  name: string
  printerName: string
  printerIp: string
  active: boolean
  createdAt: Date
  updatedAt: Date
}

// Ingredient stock adjustment
export interface StockAdjustment {
  quantity?: number
  newStock?: number
  reason: string
  createdBy: string
}

// Low stock ingredient
export interface LowStockIngredient {
  id: string
  name: string
  stock: number
  minStock: number
  unit: string
}

// Coupon data
export interface CouponData {
  code: string
  description?: string
  discountType: 'PERCENTAGE' | 'FIXED'
  discountValue: number
  validFrom: Date
  validUntil: Date
  maxUses?: number
  minOrder?: number
  active: boolean
}

// Table data
export interface TableData {
  number: number
  status: string
  x: number
  y: number
  capacity: number
}

// Product data
export interface ProductData {
  name: string
  price: number
  description?: string
  categoryId: string
  image?: string
  active: boolean
  bom?: { ingredientId: string; quantity: number; unit: string }[]
}

// User data
export interface UserData {
  name: string
  password: string
  role: string
  avatar?: string
  active: boolean
}

// Settings data
export interface SettingsData {
  restaurantName: string
  address: string
  phone: string
  email: string
  vat: string
  currency: string
  timezone: string
  language: string
  primaryColor: string
  logoUrl: string
  headerText: string
  footerText: string
  enableKitchenPrint: boolean
  enableReceiptPrint: boolean
  printerIp: string
  printerName: string
  kitchenPrinterIp: string
  kitchenPrinterName: string
  taxRate: number
  serviceCharge: number
}

// Ingredient data
export interface IngredientData {
  name: string
  unit: string
  stock: number
  minStock: number
  cost: number
}

// Order Status enum
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SENT_TO_KITCHEN' | 'READY_TO_SERVE' | 'SERVED' | 'COMPLETED' | 'CANCELLED'

// Order Payment Input
export interface OrderPaymentInput {
  amount: number
  method: 'CASH' | 'CARD' | 'DIGITAL_WALLET'
  notes?: string
}
