import type { Response } from 'express';
import { dbService } from '../services/db.service.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

export const getPayments = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const userEmail = req.user.email;
        const role = req.user.role;

        let tenants = [];

        if (role === 'admin') {
            // Admin sees all payments for their properties
            tenants = await dbService.getTenants(userId);
        } else {
            // Tenant sees only their own payments
            // Note: Since 'getTenants(userId)' filters by OWNER ID, 
            // a tenant user cannot use that method to find THEMSELVES if they are just a tenant.
            // We need to fetch all tenants (or scan the DB) and match by email.
            // Ideally, we would have a better link, but for now email match is safest.
            const allTenants = await dbService.getTenants();
            tenants = allTenants.filter(t => t.email === userEmail);
        }

        const payments = tenants.map(t => {
            const isPaid = t.status === 'current';
            const isOverdue = t.status === 'overdue';

            // Mock dates for demonstration
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const dueDate = `${year}-${month}-05`; // Due on the 5th
            const paidDate = isPaid ? `${year}-${month}-03` : undefined;

            return {
                id: `pay-${t.id}`, // Unique ID for table keys
                tenant: t.name,
                tenantEmail: t.email,
                property: t.property,
                amount: t.rentAmount,
                dueDate: dueDate,
                paidDate: paidDate, // calculated based on status
                status: isPaid ? 'paid' : (isOverdue ? 'overdue' : 'pending'),
                method: isPaid ? 'Transferencia' : undefined
            };
        });

        res.json(payments);

    } catch (error) {
        console.error('Get payments error:', error);
        res.status(500).json({ message: 'Error fetching payments' });
    }
};
