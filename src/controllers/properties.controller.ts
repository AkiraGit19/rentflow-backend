import type { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { dbService } from '../services/db.service.js';
import type { Property } from '../models/types.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

export const getProperties = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const properties = await dbService.getProperties(userId);
        res.json(properties);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching properties' });
    }
};

export const getPropertyById = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const properties = await dbService.getProperties();
        const property = properties.find(p => p.id === id && p.ownerId === userId);

        if (!property) {
            res.status(404).json({ message: 'Property not found' });
            return;
        }

        res.json(property);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching property' });
    }
};

export const createProperty = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const propertyData: Property = {
            id: uuidv4(),
            ownerId: userId,
            ...req.body
        };

        const newProperty = await dbService.addProperty(propertyData);
        res.status(201).json(newProperty);
    } catch (error) {
        res.status(500).json({ message: 'Error creating property' });
    }
};

export const updateProperty = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Check ownership first
        const properties = await dbService.getProperties();
        const existingProperty = properties.find(p => p.id === id && p.ownerId === userId);

        if (!existingProperty) {
            res.status(404).json({ message: 'Property not found' });
            return;
        }

        const updatedProperty = await dbService.updateProperty(id!, { ...req.body, ownerId: userId }); // Prevent owner change

        if (!updatedProperty) {
            res.status(404).json({ message: 'Property not found' });
            return;
        }

        res.json(updatedProperty);
    } catch (error) {
        res.status(500).json({ message: 'Error updating property' });
    }
};

export const deleteProperty = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Check ownership first
        const properties = await dbService.getProperties();
        const existingProperty = properties.find(p => p.id === id && p.ownerId === userId);

        if (!existingProperty) {
            res.status(404).json({ message: 'Property not found' });
            return;
        }

        const success = await dbService.deleteProperty(id!);

        if (!success) {
            res.status(404).json({ message: 'Property not found' });
            return;
        }

        res.status(200).json({ message: 'Property deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting property' });
    }
};
