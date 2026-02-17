/**
 * TypeScript interfaces to eliminate 'any' types
 * Production-ready type safety
 */

// Network Information API
export interface NavigatorConnection {
  downlink?: number // Mbps
  effectiveType?: '2g' | '3g' | '4g' | 'slow-2g'
  rtt?: number // Round trip time in ms
  saveData?: boolean
  addEventListener?: (type: string, listener: EventListener) => void
  removeEventListener?: (type: string, listener: EventListener) => void
}

export interface NavigatorWithConnection extends Navigator {
  connection?: NavigatorConnection
  mozConnection?: NavigatorConnection
  webkitConnection?: NavigatorConnection
}

// Sync Manager
export interface SyncPayload {
  id?: string
  [key: string]: unknown
}

export interface SyncQueueItemData {
  type: string
  entityId: string
  payload: SyncPayload
  timestamp: number
  retries: number
  lastError?: string
  updatedAt: number
}

// API Responses
export interface ApiErrorResponse {
  error?: string
  message?: string
  details?: Array<{
    field: string
    message: string
  }>
}

export interface ApiResponse<T> {
  data?: T
  error?: ApiErrorResponse
  success?: boolean
}

// Form Data Types
export interface OrderFormData {
  tableId?: string
  tableNumber?: number
  customerName?: string
  isTakeaway: boolean
  pickupTime?: string
  guests?: number
  items: OrderItemFormData[]
  total: number
  paymentMethod?: 'CASH' | 'CARD'
  notes?: string
  status?: OrderStatus
}

export interface OrderItemFormData {
  productId: string
  quantity: number
  course?: string
  selectedModifiers?: string[]
  variationName?: string
  variationPrice?: number
  notes?: string
  isSentToKitchen?: boolean
}

export interface CustomerFormData {
  name: string
  phone?: string
  email?: string
  address?: string
  notes?: string
}

export interface TableUpdateData {
  status?: TableStatus
  x?: number
  y?: number
  capacity?: number
  seatedAt?: string | null
}

export interface ProductFormData {
  name: string
  price: number
  categoryId: string
  defaultCourse?: CourseType
  unit?: string
  image?: string
  color?: string
  stock?: number
  isAvailable?: boolean
  modifiers?: string[]
  variations?: ProductVariation[]
}

// Product and Order types to eliminate 'any' types
export interface ProductVariation {
  id: string
  name: string
  price: number
  description?: string
}

export interface Product {
  id: string
  name: string
  price: number
  description?: string
  categoryId: string
  image?: string
  active: boolean
  createdAt: Date
  updatedAt: Date
  variations?: ProductVariation[]
  bom?: BOMItem[]
}

export interface BOMItem {
  id: string
  productId: string
  quantity: number
  unit: string
}

export interface CartItem {
  id: string
  productId: string
  productName: string
  price: number
  quantity: number
  notes?: string
  variation?: ProductVariation
  courseId?: CourseType
}

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  productName: string
  price: number
  quantity: number
  notes?: string
  variation?: ProductVariation
  courseId?: CourseType
  createdAt: Date
}

export interface OrderDetails {
  selectedItems: OrderItem[]
  subtotal: number
  tax: number
  total: number
  paymentMethod: 'CASH' | 'CARD'
}

export interface User {
  id: string
  name: string
  role: string
  avatar?: string
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Customer {
  id: string
  name: string
  phone?: string
  email?: string
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface Table {
  id: string
  number: number
  status: TableStatus
  x: number
  y: number
  capacity: number
  createdAt: Date
  updatedAt: Date
}

export interface PrintArea {
  id: string
  name: string
  printerName: string
  printerIp: string
  active: boolean
  createdAt: Date
  updatedAt: Date
}

// Enums as types
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'AWAITING_PAYMENT' | 'REFUNDED'
export type TableStatus = 'LIBERO' | 'OCCUPATO' | 'CONTO' | 'PULIRE'
export type CourseType = 'ANTIPASTI' | 'PRIMI' | 'SECONDI' | 'CONTORNI' | 'DESSERT' | 'BEVANDE' | 'ALTRO'
export type UserRole = 'SUPER_ADMIN' | 'SHOP_MANAGER' | 'WAITER' | 'KITCHEN'
export type PaymentMethod = 'CASH' | 'CARD'

// WebSocket message types
export interface WebSocketMessage<T = unknown> {
  type: string
  data?: T
  [key: string]: unknown
}

export interface OrderWebSocketMessage extends WebSocketMessage {
  type: 'ORDER_CREATED' | 'ORDER_UPDATED' | 'ORDER_DELETED'
  order: any // Will be typed when we have full Order interface
}

export interface TableWebSocketMessage extends WebSocketMessage {
  type: 'TABLE_UPDATED'
  table: any
}

// Middleware types
export interface AuthContext {
  user: User
  set: any
}

export interface ValidationContext {
  body: any
  set: any
}

export interface QueryContext {
  query: any
  set: any
}

// Event handlers
export type VoidFunction = () => void
export type AsyncVoidFunction = () => Promise<void>
export type EventHandler<T = Event> = (event: T) => void
export type AsyncEventHandler<T = Event> = (event: T) => Promise<void>
