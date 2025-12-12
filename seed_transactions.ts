import { v4 as uuidv4 } from 'uuid';
import { dbService } from './src/services/db.service.js';
import type { Transaction } from './src/models/types.js';

const seedTransactions = async () => {
    try {
        const db = await dbService.readData();
        const transactions: Transaction[] = [];

        // Tenants representing active leases
        const tenants = db.tenants;

        // Generate transactions for the last 12 months
        const today = new Date();

        for (let i = 0; i < 12; i++) {
            const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const monthStr = date.toISOString().slice(0, 7); // YYYY-MM

            for (const tenant of tenants) {
                // Skip if tenant has no property linked
                if (!tenant.propertyId && !tenant.property) continue;

                // Simple logic:
                // Previous months (i > 0) -> 'paid'
                // Current month (i === 0) -> use current status from tenant record

                let status: 'paid' | 'pending' | 'overdue' = 'paid';

                if (i === 0) {
                    if (tenant.status === 'current') status = 'paid';
                    else if (tenant.status === 'overdue') status = 'overdue';
                    else status = 'pending';
                }

                // Determine effective paid date (randomized slightly within month)
                const paymentDate = new Date(date);
                paymentDate.setDate(2 + Math.floor(Math.random() * 5)); // 2nd to 6th
                const dateStr = status === 'paid' ? paymentDate.toISOString().split('T')[0] : date.toISOString().split('T')[0];

                // Find property ID if missing in tenant (fallback to name match)
                let propId = tenant.propertyId;
                if (!propId) {
                    const prop = db.properties.find(p => p.name === tenant.property);
                    if (prop) propId = prop.id;
                }

                if (propId) {
                    transactions.push({
                        id: uuidv4(),
                        propertyId: propId,
                        tenantId: tenant.id,
                        amount: tenant.rentAmount,
                        date: dateStr,
                        status: i === 0 && status !== 'paid' ? status : 'paid', // Force past mocks to paid
                        type: 'rent'
                    });
                }
            }
        }

        db.transactions = transactions;
        await dbService.writeData(db);
        console.log(`Seeded ${transactions.length} transactions.`);

    } catch (error) {
        console.error('Seeding error:', error);
    }
};

seedTransactions();
