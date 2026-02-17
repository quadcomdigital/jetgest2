
import { Product, MenuSection, User, UserRole, Customer } from './types';

export const PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Gggg',
    price: 8.00,
    category: 'DISPENSA',
    defaultCourse: 'PRIMI',
    unit: 'AL KG',
    image: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: '2',
    name: 'Lenticchie Rosse 500g',
    price: 3.00,
    category: 'DISPENSA',
    defaultCourse: 'CONTORNI',
    unit: 'PEZZO',
    image: 'https://images.unsplash.com/photo-1515942400420-2b98fed1f515?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: '3',
    name: 'Limoni BIO',
    price: 0.00,
    category: 'FRUTTA',
    defaultCourse: 'ALTRO',
    unit: '1KG',
    image: 'https://images.unsplash.com/photo-1585059895312-585868832a81?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: '4',
    name: 'Papaya BIO',
    price: 8.00,
    category: 'FRUTTA',
    defaultCourse: 'DESSERT',
    unit: 'AL KG',
    image: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: '5',
    name: 'Pomodori Ciliegino',
    price: 4.50,
    category: 'VERDURA',
    defaultCourse: 'CONTORNI',
    unit: 'AL KG',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&q=80&w=400'
  }
];

export const MOCK_USERS: User[] = [
  {
    id: 'u1',
    name: 'Admin Boss',
    pin: '9999',
    role: UserRole.SUPER_ADMIN,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin'
  },
  {
    id: 'u2',
    name: 'Mario Manager',
    pin: '1234',
    role: UserRole.SHOP_MANAGER,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mario'
  },
  {
    id: 'u3',
    name: 'Luigi Waiter',
    pin: '0000',
    role: UserRole.WAITER,
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Luigi'
  }
];

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'c1',
    name: 'Giuseppe Verdi',
    phone: '333 1234567',
    email: 'giuseppe@email.com',
    address: 'Via Roma 10, Milano',
    totalSpent: 124.50,
    lastVisit: new Date(Date.now() - 86400000 * 2)
  },
  {
    id: 'c2',
    name: 'Maria Rossi',
    phone: '333 9876543',
    address: 'Corso Italia 5, Roma',
    totalSpent: 45.00,
    lastVisit: new Date(Date.now() - 86400000 * 10),
    notes: 'Allergica alle noci'
  }
];

export const INITIAL_CATEGORIES = [
  'DISPENSA',
  'FRUTTA',
  'VERDURA',
  'VINI'
];
