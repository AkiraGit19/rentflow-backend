export interface User {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'tenant';
    avatar?: string;
    passwordHash?: string;
}

export type PropertyStatus = 'Occupied' | 'Vacant' | 'Maintenance';

export interface Property {
    id: string;
    ownerId: string;
    name: string;
    address: string;
    type: string;
    units: number;
    status: PropertyStatus;
    image?: string;
    monthlyRevenue: number;
    tenantName?: string;
}

export interface Tenant {
    id: number;
    ownerId: string;
    name: string;
    email: string;
    phone: string;
    property: string;
    propertyId?: string;
    rentAmount: number;
    status: 'current' | 'overdue' | 'pending';
    moveInDate?: string;
    contractStart?: string;
    contractEnd: string;
    lateFeePct?: number;
    daysOverdue?: number;
    balance?: number;
}

export interface Transaction {
    id: string;
    propertyId: string;
    tenantId: number;
    amount: number;
    date: string; // ISO Date YYYY-MM-DD
    status: 'paid' | 'pending' | 'overdue';
    type: 'rent';
}

export interface DbSchema {
    system?: {
        lastBillingPeriod: string;
    };
    users: User[];
    properties: Property[];
    tenants: Tenant[];
    transactions: Transaction[];
}
