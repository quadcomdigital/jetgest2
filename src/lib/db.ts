import Dexie, { Table } from 'dexie';

export interface LocalOrder {
    id: string;
    tableId: string;
    items: any[];
    total: number;
    status: string;
    createdAt: Date;
    updatedAt: number; // Timestamp for LWW conflict resolution
    synced: boolean;
}

export interface LocalProduct {
    id: string;
    name: string;
    price: number;
    categoryId: string;
    description?: string;
    imageUrl?: string;
    isActive: boolean;
    updatedAt: number;
}

export interface LocalCategory {
    id: string;
    name: string;
    updatedAt: number;
}

export interface LocalTable {
    id: string;
    number: number;
    status: string;
    capacity: number;
    x: number;
    y: number;
    updatedAt: number;
}

export interface LocalCustomer {
    id: string;
    name: string;
    phone?: string;
    email?: string;
    address?: string;
    notes?: string;
    updatedAt: number;
}

export interface LocalSettings {
    id: string;
    data: any;
    updatedAt: number;
}

export type SyncQueueItemType = 'CREATE_ORDER' | 'UPDATE_ORDER' | 'UPDATE_TABLE' | 'CREATE_CUSTOMER' | 'UPDATE_CUSTOMER' | 'DELETE_ORDER'

export interface SyncQueueItem {
    id?: number; // Auto-increment
    type: SyncQueueItemType;
    entityId: string; // ID of the entity to sync
    payload: any; // Full data to send to server
    timestamp: number; // When was it queued
    retries: number; // How many retry attempts
    lastError?: string; // Last error message
    updatedAt: number; // Client timestamp for conflict resolution
}

export class SmartPOSDb extends Dexie {
    orders!: Table<LocalOrder>;
    products!: Table<LocalProduct>;
    categories!: Table<LocalCategory>;
    tables!: Table<LocalTable>;
    customers!: Table<LocalCustomer>;
    settings!: Table<LocalSettings>;
    syncQueue!: Table<SyncQueueItem>;

    constructor() {
        super('SmartPOSDb');
        
        // Version 1 - Legacy schema
        this.version(1).stores({
            orders: 'id, tableId, synced, status',
            products: 'id, categoryId, name'
        });

        // Version 2 - Enhanced schema with sync queue and LWW timestamps
        this.version(2).stores({
            orders: 'id, tableId, synced, status, updatedAt',
            products: 'id, categoryId, name, updatedAt',
            categories: 'id, name, updatedAt',
            tables: 'id, number, status, updatedAt',
            customers: 'id, name, phone, email, updatedAt',
            settings: 'id, updatedAt',
            syncQueue: '++id, type, timestamp, retries, entityId'
        }).upgrade(async (tx) => {
            // Migration: Add updatedAt to existing records
            const now = Date.now();
            
            await tx.table('orders').toCollection().modify((order: any) => {
                order.updatedAt = order.updatedAt || now;
            });
            
            await tx.table('products').toCollection().modify((product: any) => {
                product.updatedAt = product.updatedAt || now;
            });
        });
    }
}

export const db = new SmartPOSDb();

