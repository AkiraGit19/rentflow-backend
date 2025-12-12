import { dbService } from './db.service';
import { v4 as uuidv4 } from 'uuid';

export class BillingService {

    async checkAndRunRollover() {
        const settings = await dbService.getSystemSettings();
        // Default to a past date if not set to trigger rollover?? 
        // Or default to current to avoid surprise? 
        // User wants it to work "for Jan 2026". 
        // If not set, we assume current period is handled manually or initialized.
        // We initialized it to '2025-12' in db.json.

        const lastPeriod = settings?.lastBillingPeriod;
        if (!lastPeriod) return; // Should not happen with our init

        const today = new Date();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth() + 1; // 1-12
        const currentPeriod = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

        if (currentPeriod > lastPeriod) {
            console.log(`[Billing] Rolling over from ${lastPeriod} to ${currentPeriod}...`);
            await this.performRollover(lastPeriod, currentPeriod);
        }
    }

    private async performRollover(periodToArchive: string, newPeriod: string) {
        // 1. Archive last month's tenant state
        const tenants = await dbService.getTenants();
        const properties = await dbService.getProperties();

        // Need the EXACT date of the period to mark transactions correctly?
        // Let's assume the transactions areDated for the "1st" of that archived month?
        // Or the date they were "due"? 
        // Actually, if we are archiving "Current" status, it means they paid.
        // If "Overdue", they didn't. 
        // Simplification: We only generate "Paid" transactions for "Current" tenants?
        // Or do we rely on the manual payments made during the month?
        // PROBLEM: If users manually created payments, we shouldn't duplicate them!
        // CHECK: If a transaction already exists for Tenant+Property+Period, don't create.

        const [year, month] = periodToArchive.split('-').map(Number);
        // Date for the transaction: 5th of that month?
        const archiveDate = `${periodToArchive}-05`;

        const transactions = await dbService.getTransactions();

        for (const tenant of tenants) {
            if (tenant.status === 'current') {
                // Check if transaction exists
                const exists = transactions.some(t =>
                    t.tenantId === tenant.id &&
                    t.date.startsWith(periodToArchive) && // Matches YYYY-MM
                    t.type === 'rent'
                );

                if (!exists) {
                    // Create "Paid" transaction for history preservation
                    const newTx = {
                        id: uuidv4(),
                        propertyId: tenant.propertyId || tenant.property, // Fallback if ID missing
                        tenantId: tenant.id,
                        amount: tenant.rentAmount,
                        date: archiveDate,
                        status: 'paid' as const,
                        type: 'rent' as const
                    };
                    // We need to append this. DbService needs addTransaction? 
                    // Or we just read, push, write.
                    // Let's update `db.service` to expose transactions write or use a raw method.
                    // Actually, `checkAndRunRollover` shouldn't be too heavy.
                    // Let's add `addTransaction` to dbService or do bulk update.
                    transactions.push(newTx);
                }
            }
        }

        // Write updated transactions (Bulk)
        const db = await dbService.readData();
        db.transactions = transactions; // Replaced/appended

        // 2. Reset Tenants for New Period
        // Set all "Current" -> "Pending"
        // Keep "Overdue" as "Overdue" (and maybe add fine?) or "Pending" + Balance?
        // User request: "reiniciará a todos... a pendiente".
        // Let's reset everyone to Pending for the new billing cycle.
        const updatedTenants = db.tenants.map(t => {
            return {
                ...t,
                status: 'pending',
                // Don't wipe balance if overdue? 
                // If they were 'current', balance is 0. 
                // If 'pending' (unpaid from prev month) -> They become 'overdue'? 
                // Complex logic. Keeping it simple as requested: "Reset to Pending".
            };
        });
        db.tenants = updatedTenants as any; // Cast fix if needed

        // 3. Update Period
        if (!db.system) db.system = { lastBillingPeriod: newPeriod };
        db.system.lastBillingPeriod = newPeriod;

        await dbService.writeData(db);
        console.log(`[Billing] Rollover complete. System is now in ${newPeriod}.`);
    }
}

export const billingService = new BillingService();
