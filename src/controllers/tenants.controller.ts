// Imports likely already correct, just ensuring context
import type { Response } from 'express';
import { dbService } from '../services/db.service.js';
import type { Tenant } from '../models/types.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

export const getTenants = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const tenants = await dbService.getTenants(userId);
        res.json(tenants);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching tenants' });
    }
};

export const getTenantById = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const tenants = await dbService.getTenants();
        const tenant = tenants.find(t => t.id === Number(id) && t.ownerId === userId);

        if (!tenant) {
            res.status(404).json({ message: 'Tenant not found' });
            return;
        }

        res.json(tenant);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching tenant' });
    }
};

export const createTenant = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const propertyName = req.body.property;
        const properties = await dbService.getProperties();
        const userProperties = properties.filter(p => p.ownerId === userId);

        // Validate that the linked property actually exists for this user
        const linkedProperty = userProperties.find(p => p.name === propertyName || p.id === req.body.propertyId);

        if (!linkedProperty) {
            res.status(400).json({ message: 'Invalid property. Please select a valid property from your list.' });
            return;
        }

        const tenants = await dbService.getTenants();
        const newId = tenants.length > 0 ? Math.max(...tenants.map(t => t.id)) + 1 : 1;

        const tenantData: Tenant = {
            // ...req.body must come after to avoid overwriting safe defaults if any, 
            // but here we want to ensure ownerId is enforced.
            ...req.body,
            id: newId,
            ownerId: userId,
            // Ensure we store both name and ID for robustness if provided/found
            property: linkedProperty.name,
            propertyId: linkedProperty.id
        };

        const newTenant = await dbService.addTenant(tenantData);

        // Update property status to Occupied
        await dbService.updateProperty(linkedProperty.id, {
            status: 'Occupied',
            tenantName: newTenant.name
        });

        res.status(201).json(newTenant);
    } catch (error) {
        res.status(500).json({ message: 'Error creating tenant' });
    }
};

export const updateTenant = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Check ownership
        const tenants = await dbService.getTenants();
        const existingTenant = tenants.find(t => t.id === Number(id) && t.ownerId === userId);

        if (!existingTenant) {
            res.status(404).json({ message: 'Tenant not found' });
            return;
        }

        // Validate property if being updated
        if (req.body.property || req.body.propertyId) {
            const properties = await dbService.getProperties();
            const propertyName = req.body.property;
            const linkedProperty = properties.find(p => p.ownerId === userId && (p.name === propertyName || p.id === req.body.propertyId));

            if (!linkedProperty) {
                res.status(400).json({ message: 'Invalid property. Please select a valid property from your list.' });
                return;
            }

            // Normalize data
            req.body.property = linkedProperty.name;
            req.body.propertyId = linkedProperty.id;
        }

        const updatedTenant = await dbService.updateTenant(Number(id), { ...req.body, ownerId: userId });

        if (!updatedTenant) {
            res.status(404).json({ message: 'Tenant not found' });
            return;
        }

        res.json(updatedTenant);
    } catch (error) {
        res.status(500).json({ message: 'Error updating tenant' });
    }
};

export const deleteTenant = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Check ownership
        const tenants = await dbService.getTenants();
        const existingTenant = tenants.find(t => t.id === Number(id) && t.ownerId === userId);

        if (!existingTenant) {
            res.status(404).json({ message: 'Tenant not found' });
            return;
        }

        const success = await dbService.deleteTenant(Number(id));

        if (!success) {
            res.status(404).json({ message: 'Tenant not found' });
            return;
        }

        // Revert property status to Vacant
        if (existingTenant.propertyId || existingTenant.property) {
            const properties = await dbService.getProperties(userId);
            const property = properties.find(p => p.id === existingTenant.propertyId || p.name === existingTenant.property);

            if (property) {
                await dbService.updateProperty(property.id, {
                    status: 'Vacant',
                    tenantName: ''
                });
            }
        }

        res.status(200).json({ message: 'Tenant deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting tenant' });
    }
};
