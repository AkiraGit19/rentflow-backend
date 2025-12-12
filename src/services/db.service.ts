import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import type { DbSchema, Property, Tenant, User } from '../models/types.js';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

const INITIAL_DATA: DbSchema = {
    users: [
        {
            id: '1',
            email: 'admin@rentflow.com',
            name: 'Admin User',
            role: 'admin',
            passwordHash: '$2b$10$FRvcU1jS1iG40C2CEbmulutnXAeqiZqjCY.cKVrzCzYV4RahxGpFu',
            avatar: 'https://ui-avatars.com/api/?name=Admin+User'
        }
    ],
    properties: [
        {
            id: uuidv4(),
            ownerId: '1',
            name: 'Sunset Apartments',
            address: '123 Sunset Blvd, Los Angeles, CA',
            type: 'Apartment',
            units: 10,
            status: 'Occupied',
            monthlyRevenue: 15000,
            tenantName: 'John Doe',
            image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=500&auto=format&fit=crop&q=60'
        },
        {
            id: uuidv4(),
            ownerId: '1',
            name: 'Ocean View Villa',
            address: '456 Ocean Dr, Miami, FL',
            type: 'House',
            units: 1,
            status: 'Vacant',
            monthlyRevenue: 5000,
            image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=500&auto=format&fit=crop&q=60'
        },
        {
            id: uuidv4(),
            ownerId: '1',
            name: 'Downtown Loft',
            address: '789 Main St, New York, NY',
            type: 'Apartment',
            units: 1,
            status: 'Occupied',
            monthlyRevenue: 3500,
            tenantName: 'Jane Smith',
            image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=500&auto=format&fit=crop&q=60'
        },
        {
            id: uuidv4(),
            ownerId: '1',
            name: 'Suburban Home',
            address: '101 Pine Ln, Austin, TX',
            type: 'House',
            units: 1,
            status: 'Maintenance',
            monthlyRevenue: 0,
            image: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=500&auto=format&fit=crop&q=60'
        },
        {
            id: uuidv4(),
            ownerId: '1',
            name: 'Mountain Cabin',
            address: '202 Hilltop Rd, Denver, CO',
            type: 'House',
            units: 1,
            status: 'Vacant',
            monthlyRevenue: 2000,
            image: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=500&auto=format&fit=crop&q=60'
        }
    ],
    tenants: [
        {
            id: 1,
            ownerId: '1',
            name: 'John Doe',
            email: 'john@example.com',
            phone: '555-0101',
            property: 'Sunset Apartments',
            rentAmount: 1500,
            status: 'current',
            contractEnd: '2025-12-31',
            balance: 0
        },
        {
            id: 2,
            ownerId: '1',
            name: 'Jane Smith',
            email: 'jane@example.com',
            phone: '555-0102',
            property: 'Downtown Loft',
            rentAmount: 3500,
            status: 'overdue',
            contractEnd: '2025-06-30',
            daysOverdue: 5,
            lateFeePct: 5,
            balance: 3675
        },
        {
            id: 3,
            ownerId: '1',
            name: 'Mike Johnson',
            email: 'mike@example.com',
            phone: '555-0103',
            property: 'Sunset Apartments',
            rentAmount: 1500,
            status: 'current',
            contractEnd: '2025-12-31',
            balance: 0
        },
        {
            id: 4,
            ownerId: '1',
            name: 'Sarah Williams',
            email: 'sarah@example.com',
            phone: '555-0104',
            property: 'Sunset Apartments',
            rentAmount: 1500,
            status: 'pending',
            contractEnd: '2026-01-01',
            balance: 0
        },
        {
            id: 5,
            ownerId: '1',
            name: 'Robert Brown',
            email: 'robert@example.com',
            phone: '555-0105',
            property: 'Sunset Apartments',
            rentAmount: 1500,
            status: 'current',
            contractEnd: '2025-12-31',
            balance: 0
        }
    ],
    transactions: []
};

export class DbService {
    private async ensureDbExists() {
        try {
            await fs.access(DB_PATH);
        } catch {
            await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
            await this.writeData(INITIAL_DATA);
        }
    }

    async readData(): Promise<DbSchema> {
        await this.ensureDbExists();
        const data = await fs.readFile(DB_PATH, 'utf-8');
        return JSON.parse(data);
    }

    async writeData(data: DbSchema): Promise<void> {
        await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    }

    async getUsers(): Promise<User[]> {
        const db = await this.readData();
        return db.users;
    }

    async getProperties(ownerId?: string): Promise<Property[]> {
        const db = await this.readData();
        if (ownerId) {
            return db.properties.filter(p => p.ownerId === ownerId);
        }
        return db.properties;
    }

    async getTenants(ownerId?: string): Promise<Tenant[]> {
        const db = await this.readData();
        if (ownerId) {
            return db.tenants.filter(t => t.ownerId === ownerId);
        }
        return db.tenants;
    }

    async getTransactions(): Promise<Transaction[]> {
        const db = await this.readData();
        return db.transactions;
    }

    async addProperty(property: Property): Promise<Property> {
        const db = await this.readData();
        db.properties.push(property);
        await this.writeData(db);
        return property;
    }

    async updateProperty(id: string, updates: Partial<Property>): Promise<Property | null> {
        const db = await this.readData();
        const index = db.properties.findIndex(p => p.id === id);
        if (index === -1) return null;

        db.properties[index] = { ...db.properties[index]!, ...updates };
        await this.writeData(db);
        return db.properties[index]!;
    }

    async deleteProperty(id: string): Promise<boolean> {
        const db = await this.readData();
        const initialLength = db.properties.length;
        db.properties = db.properties.filter(p => p.id !== id);
        if (db.properties.length === initialLength) return false;

        await this.writeData(db);
        return true;
    }

    async addTenant(tenant: Tenant): Promise<Tenant> {
        const db = await this.readData();
        db.tenants.push(tenant);
        await this.writeData(db);
        return tenant;
    }

    async updateTenant(tenantId: number, data: Partial<Tenant>): Promise<void> {
        const db = await this.readData();
        const index = db.tenants.findIndex(t => t.id === tenantId);
        if (index !== -1) {
            // Type assertion to bypass exactOptionalPropertyTypes constraint for partial updates
            db.tenants[index] = { ...db.tenants[index], ...data } as Tenant;
            await this.writeData(db);
        }
    }

    async getSystemSettings() {
        const db = await this.readData();
        return db.system;
    }

    async updateSystemSettings(data: { lastBillingPeriod: string }) {
        const db = await this.readData();
        db.system = { ...db.system, ...data };
        await this.writeData(db);
    }

    async deleteTenant(id: number): Promise<boolean> {
        const db = await this.readData();
        const initialLength = db.tenants.length;
        db.tenants = db.tenants.filter(t => t.id !== id);
        if (db.tenants.length === initialLength) return false;

        await this.writeData(db);
        return true;
    }
}

export const dbService = new DbService();
