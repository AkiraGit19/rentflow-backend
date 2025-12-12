import { Router } from 'express';
import { login, register, me } from '../controllers/auth.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import {
    createProperty,
    deleteProperty,
    getProperties,
    getPropertyById,
    updateProperty
} from '../controllers/properties.controller.js';
import {
    createTenant,
    deleteTenant,
    getTenantById,
    getTenants,
    updateTenant
} from '../controllers/tenants.controller.js';

import { getDashboardStats } from '../controllers/dashboard.controller.js';
import { getAccountingSummary } from '../controllers/accounting.controller.js';
import { getPayments } from '../controllers/payments.controller.js';

const router = Router();

// Auth Routes
router.post('/auth/login', login);
router.post('/auth/register', register);
router.get('/auth/me', authenticateToken, me);

// Dashboard Routes
router.get('/dashboard/stats', authenticateToken, getDashboardStats);

// Accounting Routes
router.get('/accounting/summary', authenticateToken, getAccountingSummary);

// Payment Routes
router.get('/payments', authenticateToken, getPayments);

// Property Routes
router.get('/properties', authenticateToken, getProperties);
router.get('/properties/:id', authenticateToken, getPropertyById);
router.post('/properties', authenticateToken, createProperty);
router.put('/properties/:id', authenticateToken, updateProperty);
router.delete('/properties/:id', authenticateToken, deleteProperty);

// Tenant Routes
router.get('/tenants', authenticateToken, getTenants);
router.get('/tenants/:id', authenticateToken, getTenantById);
router.post('/tenants', authenticateToken, createTenant);
router.put('/tenants/:id', authenticateToken, updateTenant);
router.delete('/tenants/:id', authenticateToken, deleteTenant);

export default router;
