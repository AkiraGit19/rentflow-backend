import { dbService } from './src/services/db.service';

const restoreStatus = async () => {
    console.log("Restoring tenant statuses based on Dec 2025 transactions...");
    const db = await dbService.readData();
    const transactions = db.transactions;
    const tenants = db.tenants;

    let updatedCount = 0;

    for (const tenant of tenants) {
        // Find if they paid in Dec 2025
        const decPayment = transactions.find(t =>
            t.tenantId === tenant.id &&
            t.date.startsWith('2025-12') &&
            t.status === 'paid' &&
            t.type === 'rent'
        );

        if (decPayment) {
            console.log(`- Marking ${tenant.name} as Current (Found payment ${decPayment.id})`);
            tenant.status = 'current';
            updatedCount++;
        }
    }

    db.tenants = tenants;
    await dbService.writeData(db);
    console.log(`Updated ${updatedCount} tenants.`);
};

restoreStatus();
