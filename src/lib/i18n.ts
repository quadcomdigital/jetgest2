/**
 * Type-safe i18n system for JetGest2
 * Simple, lightweight, production-ready
 */

export const messages = {
  // Network & Sync
  network: {
    connected: 'Connection restored!',
    connectedWithSync: 'Connection restored! Syncing {count} items...',
    offline: 'No connection. Offline mode active.',
    syncing: 'Syncing...',
    synced: 'Synced',
    pending: '{count} pending',
    offlinePending: '{count} offline',
  },

  // Sync errors
  sync: {
    error: 'Unable to sync {type}. Retry manually.',
    failed: 'Sync error: Reload page',
    queueEmpty: 'Everything is synced!',
    processing: 'Processing {count} items in sync queue',
    maxRetriesReached: 'Failed to sync after {retries} attempts',
  },

  // Common buttons
  buttons: {
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    close: 'Close',
    open: 'Open',
    print: 'Print',
    send: 'Send',
    back: 'Back',
    next: 'Next',
    search: 'Search',
    filter: 'Filter',
    export: 'Export',
    import: 'Import',
    refresh: 'Refresh',
    reset: 'Reset',
    apply: 'Apply',
    clear: 'Clear',
    select: 'Select',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
  },

  // Tables
  tables: {
    title: 'Tables',
    table: 'Table',
    tableNumber: 'Table {number}',
    status: 'Status',
    available: 'Available',
    occupied: 'Occupied',
    bill: 'Bill',
    toClean: 'To Clean',
    guests: 'Guests',
    server: 'Server',
    noTables: 'No tables available',
    addTable: 'Add Table',
    editTable: 'Edit Table',
    deleteTable: 'Delete Table',
    tableOccupied: 'Table already occupied. Use "Add items" to add products.',
    switchTable: 'Switch Table',
    mergeTable: 'Merge Table',
  },

  // Orders
  orders: {
    title: 'Orders',
    order: 'Order',
    orderNumber: 'Order #{number}',
    newOrder: 'New Order',
    currentOrder: 'Current Order',
    addItems: 'Add Items',
    addProducts: 'Add Products',
    removeItem: 'Remove Item',
    editQuantity: 'Edit Quantity',
    total: 'Total',
    subtotal: 'Subtotal',
    discount: 'Discount',
    quantity: 'Quantity',
    price: 'Price',
    notes: 'Notes',
    addNote: 'Add Note',
    editNote: 'Edit Note',
    status: 'Status',
    pending: 'Pending',
    preparing: 'Preparing',
    ready: 'Ready',
    served: 'Served',
    paid: 'Paid',
    cancelled: 'Cancelled',
    cannotModifyClosedRegister: 'Cannot modify order from closed register.',
    closedRegisterForOrder: 'Register closed for this order.',
    deleteLastItem: 'Deleting last item auto-saves changes.',
    noOrders: 'No orders',
    selectTable: 'Select a table',
    sendToKitchen: 'Send to Kitchen',
    printReceipt: 'Print Receipt',
    deleteOrder: 'Delete Order',
    confirmDelete: 'Are you sure you want to delete this order?',
  },

  // Kitchen
  kitchen: {
    title: 'Kitchen',
    inPreparation: 'In Preparation',
    ready: 'Ready',
    markAsReady: 'Mark as Ready',
    markAsPreparing: 'Mark as Preparing',
    course: 'Course',
    table: 'Table',
    time: 'Time',
    noOrders: 'No orders in kitchen',
  },

  // Menu & Products
  menu: {
    title: 'Menu',
    category: 'Category',
    categories: 'Categories',
    product: 'Product',
    products: 'Products',
    addCategory: 'Add Category',
    editCategory: 'Edit Category',
    deleteCategory: 'Delete Category',
    addProduct: 'Add Product',
    editProduct: 'Edit Product',
    deleteProduct: 'Delete Product',
    name: 'Name',
    description: 'Description',
    price: 'Price',
    available: 'Available',
    outOfStock: 'Out of Stock',
    image: 'Image',
    uploadImage: 'Upload Image',
    noProducts: 'No products available',
    noCategories: 'No categories',
    variations: 'Variations',
    addVariation: 'Add Variation',
    ingredients: 'Ingredients',
    addIngredient: 'Add Ingredient',
  },

  // Inventory
  inventory: {
    title: 'Inventory',
    ingredient: 'Ingredient',
    ingredients: 'Ingredients',
    stock: 'Stock',
    unit: 'Unit',
    minStock: 'Min. Stock',
    currentStock: 'Current Stock',
    addIngredient: 'Add Ingredient',
    editIngredient: 'Edit Ingredient',
    deleteIngredient: 'Delete Ingredient',
    lowStock: 'Low Stock',
    movement: 'Movement',
    movements: 'Movements',
    load: 'Load',
    unload: 'Unload',
    adjustment: 'Adjustment',
    supplier: 'Supplier',
    cost: 'Cost',
    date: 'Date',
    noIngredients: 'No ingredients',
    ingredientNotFound: 'Ingredient not found',
  },

  // Customers
  customers: {
    title: 'Customers',
    customer: 'Customer',
    addCustomer: 'Add Customer',
    editCustomer: 'Edit Customer',
    deleteCustomer: 'Delete Customer',
    name: 'Name',
    phone: 'Phone',
    email: 'Email',
    address: 'Address',
    notes: 'Notes',
    noCustomers: 'No customers',
    searchCustomer: 'Search customer...',
    totalOrders: 'Total Orders',
    totalSpent: 'Total Spent',
    lastVisit: 'Last Visit',
  },

  // Takeaway
  takeaway: {
    title: 'Takeaway',
    newOrder: 'New Takeaway Order',
    inPreparation: 'In Preparation',
    ready: 'Ready for Pickup',
    all: 'All',
    pickupTime: 'Pickup Time',
    customerName: 'Customer Name',
    customerPhone: 'Customer Phone',
    noOrders: 'No takeaway orders',
    markAsReady: 'Mark as Ready',
    markAsPreparing: 'Mark as Preparing',
    completeOrder: 'Complete Order',
  },

  // Cash Register
  cashRegister: {
    title: 'Cash Register',
    open: 'Open Register',
    close: 'Close Register',
    openRegister: 'Open Register',
    closeRegister: 'Close Register',
    currentRegister: 'Current Register',
    openingBalance: 'Opening Balance',
    closingBalance: 'Closing Balance',
    expectedBalance: 'Expected Balance',
    actualBalance: 'Actual Balance',
    difference: 'Difference',
    sales: 'Sales',
    totalSales: 'Total Sales',
    cashSales: 'Cash Sales',
    cardSales: 'Card Sales',
    ordersCount: 'Orders Count',
    openedAt: 'Opened At',
    closedAt: 'Closed At',
    openedBy: 'Opened By',
    closedBy: 'Closed By',
    noOpenRegister: 'No open register to close.',
    alreadyOpen: 'A register is already open. Close it before opening a new one.',
    noClosures: 'No closures recorded',
    notes: 'Notes',
  },

  // Payments
  payments: {
    payment: 'Payment',
    paymentMethod: 'Payment Method',
    cash: 'Cash',
    card: 'Card',
    other: 'Other',
    paid: 'Paid',
    unpaid: 'Unpaid',
    partial: 'Partial',
    change: 'Change',
    received: 'Received',
    total: 'Total',
    pay: 'Pay',
    split: 'Split Payment',
  },

  // Coupons & Discounts
  coupons: {
    title: 'Coupons',
    coupon: 'Coupon',
    discount: 'Discount',
    code: 'Code',
    type: 'Type',
    percentage: 'Percentage',
    fixedAmount: 'Fixed Amount',
    minimumOrder: 'Minimum order €{amount}',
    maxUses: 'Max Uses',
    usedCount: 'Times Used',
    validFrom: 'Valid From',
    validUntil: 'Valid Until',
    active: 'Active',
    inactive: 'Inactive',
    expired: 'Expired',
    addCoupon: 'Add Coupon',
    editCoupon: 'Edit Coupon',
    deleteCoupon: 'Delete Coupon',
    applyCoupon: 'Apply Coupon',
    removeCoupon: 'Remove Coupon',
  },

  // Users
  users: {
    title: 'Users',
    user: 'User',
    addUser: 'Add User',
    editUser: 'Edit User',
    deleteUser: 'Delete User',
    username: 'Username',
    password: 'Password',
    role: 'Role',
    roles: {
      superAdmin: 'Super Admin',
      shopManager: 'Shop Manager',
      waiter: 'Waiter',
      kitchen: 'Kitchen',
    },
    active: 'Active',
    inactive: 'Inactive',
    lastLogin: 'Last Login',
    noUsers: 'No users',
  },

  // Settings
  settings: {
    title: 'Settings',
    general: 'General',
    restaurant: 'Restaurant',
    restaurantName: 'Restaurant Name',
    address: 'Address',
    phone: 'Phone',
    email: 'Email',
    vat: 'VAT Number',
    currency: 'Currency',
    timezone: 'Timezone',
    language: 'Language',
    theme: 'Theme',
    printer: 'Printer',
    printers: 'Printers',
    receipt: 'Receipt',
    kitchen: 'Kitchen',
    notifications: 'Notifications',
    backup: 'Backup',
    restore: 'Restore',
    export: 'Export Data',
    import: 'Import Data',
    save: 'Save Settings',
  },

  // History & Analytics
  history: {
    title: 'Order History',
    period: 'Period',
    today: 'Today',
    yesterday: 'Yesterday',
    thisWeek: 'This Week',
    thisMonth: 'This Month',
    custom: 'Custom Range',
    from: 'From',
    to: 'To',
    noOrders: 'No orders found',
    revenue: 'Revenue',
    totalOrders: 'Total Orders',
    averageOrder: 'Average Order',
    viewDetails: 'View Details',
  },

  // Print & Receipts
  receipts: {
    receipt: 'Receipt',
    invoice: 'Invoice',
    table: 'Table',
    takeaway: 'Takeaway',
    customer: 'Customer',
    date: 'Date',
    time: 'Time',
    items: 'Items',
    thankYou: 'Thank you!',
    guests: 'Guests',
    printArea: 'Print Area',
  },

  // UI States
  ui: {
    loading: 'Loading...',
    saving: 'Saving...',
    deleting: 'Deleting...',
    sending: 'Sending...',
    processing: 'Processing...',
    noData: 'No data available',
    error: 'An error occurred',
    success: 'Success!',
    retry: 'Retry',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    save: 'Save',
    yes: 'Yes',
    no: 'No',
    ok: 'OK',
    search: 'Search...',
    select: 'Select',
    optional: 'Optional',
    required: 'Required',
  },

  // Validation
  validation: {
    required: 'This field is required',
    invalidEmail: 'Invalid email address',
    invalidPhone: 'Invalid phone number',
    minLength: 'Minimum {min} characters',
    maxLength: 'Maximum {max} characters',
    minValue: 'Minimum value is {min}',
    maxValue: 'Maximum value is {max}',
    positiveNumber: 'Must be a positive number',
    invalidFormat: 'Invalid format',
  },

  // Auth
  auth: {
    login: 'Login',
    logout: 'Logout',
    username: 'Username',
    password: 'Password',
    rememberMe: 'Remember Me',
    forgotPassword: 'Forgot Password?',
    invalidCredentials: 'Invalid username or password',
    sessionExpired: 'Session expired. Please login again.',
    unauthorized: 'Unauthorized access',
  },

  // Courses
  courses: {
    appetizers: 'Appetizers',
    firstCourse: 'First Course',
    secondCourse: 'Second Course',
    sideDishes: 'Side Dishes',
    desserts: 'Desserts',
    beverages: 'Beverages',
    other: 'Other',
  },

  // Common
  common: {
    name: 'Name',
    description: 'Description',
    price: 'Price',
    quantity: 'Quantity',
    total: 'Total',
    notes: 'Notes',
    date: 'Date',
    time: 'Time',
    status: 'Status',
    actions: 'Actions',
    details: 'Details',
    search: 'Search',
    filter: 'Filter',
    all: 'All',
    active: 'Active',
    inactive: 'Inactive',
    enabled: 'Enabled',
    disabled: 'Disabled',
  },
} as const

// Type for nested keys like 'network.connected'
type NestedKeyOf<T> = {
  [K in keyof T]: T[K] extends object
    ? `${K & string}.${NestedKeyOf<T[K]> & string}`
    : K & string
}[keyof T]

export type MessageKey = NestedKeyOf<typeof messages>

/**
 * Get translated message with interpolation
 * @example t('network.connectedWithSync', { count: 5 })
 */
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const keys = key.split('.')
  let value: any = messages

  for (const k of keys) {
    value = value?.[k]
  }

  if (typeof value !== 'string') {
    console.warn(`Translation key not found: ${key}`)
    return key
  }

  if (!params) return value

  // Simple interpolation: replace {key} with value
  return value.replace(/\{(\w+)\}/g, (match, paramKey) => {
    const replacement = params[paramKey]
    return replacement !== undefined ? String(replacement) : match
  })
}

/**
 * Pluralization helper
 * @example plural(count, 'item', 'items')
 */
export function plural(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural
}
