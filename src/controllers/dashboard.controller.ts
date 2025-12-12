import type { Request, Response } from 'express';
import { dbService } from '../services/db.service.js';

export const getDashboardStats = async (req: Request, res: Response) => {
    try {
        // @ts-ignore
        const userId = req.user?.id;
        const properties = await dbService.getProperties(userId);
        const totalProperties = properties.length;

        const occupiedProperties = properties.filter(p => p.status === 'Occupied').length;
        // In this simple model, "units" per property might vary, but let's assume status applies to the whole property for now
        // or sum units if we wanted strictly unit-based occupancy. 
        // Given the DB schema, 'units' is a number but 'status' is per property.
        // Let's treat "Occupancy Rate" as % of 'Occupied' properties vs Total for simplicity unless units are key.
        // Actually, let's use units for more "realism" if possible, but we don't track unit-level status strictly.
        // We'll trust the property 'status' field.

        const occupancyRate = totalProperties > 0 ? (occupiedProperties / totalProperties) * 100 : 0;
        const vacancyRate = 100 - occupancyRate;

        // Rental Listings: Properties that are Vacant
        const rentalListings = properties.filter(p => p.status === 'Vacant');

        // Mock evolution data (last 6 months)
        const occupancyEvolution = [
            { month: 'Jul', rate: 65 },
            { month: 'Aug', rate: 70 },
            { month: 'Sep', rate: 75 },
            { month: 'Oct', rate: 72 },
            { month: 'Nov', rate: 80 },
            { month: 'Dec', rate: occupancyRate } // Current
        ];

        res.json({
            overview: {
                totalProperties,
                activeProperties: totalProperties, // Assuming all in DB are "active" management
                occupancyRate: Math.round(occupancyRate),
                vacancyRate: Math.round(vacancyRate),
                totalUnits: properties.reduce((sum, p) => sum + p.units, 0)
            },
            rentalListings,
            occupancyEvolution
        });

    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
