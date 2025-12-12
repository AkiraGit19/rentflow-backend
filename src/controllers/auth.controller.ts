import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { dbService } from '../services/db.service.js';
import { authService } from '../services/auth.service.js';
import type { User } from '../models/types.js';

export const register = async (req: Request, res: Response) => {
    try {
        const { email, password, name, role } = req.body;

        if (!email || !password || !name) {
            res.status(400).json({ message: 'Missing required fields' });
            return;
        }

        const users = await dbService.getUsers();
        if (users.find(u => u.email === email)) {
            res.status(409).json({ message: 'Email already exists' });
            return;
        }

        const passwordHash = await authService.hashPassword(password);

        const newUser: User = {
            id: uuidv4(),
            email,
            name,
            role: role || 'tenant',
            passwordHash,
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}`
        };

        const usersList = await dbService.readData();
        usersList.users.push(newUser);
        await dbService.writeData(usersList);

        const token = authService.generateToken(newUser);

        // Don't return the hash
        const { passwordHash: _, ...userWithoutHash } = newUser;

        res.status(201).json({ user: userWithoutHash, token });

    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const users = await dbService.getUsers();
        const user = users.find(u => u.email === email);

        if (!user || !user.passwordHash) {
            // Check for legacy admin mock if needed, or just fail
            // For now, let's keep the hardcoded admin as a fallback if not in DB yet? 
            // Better to rely on DB for "production ready" feel.

            // Allow the seeded admin to work if we update the seed or if we check plain text (NOT SECURE).
            // Let's assume we want strict security.
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        const isValid = await authService.comparePassword(password, user.passwordHash);

        if (!isValid) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        const token = authService.generateToken(user);

        // Don't return the hash
        const { passwordHash: _, ...userWithoutHash } = user;

        res.json({
            user: userWithoutHash,
            token
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const me = async (req: Request, res: Response) => {
    try {
        // @ts-ignore - req.user is set by middleware
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        const users = await dbService.getUsers();
        const user = users.find(u => u.id === userId);

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const { passwordHash: _, ...userWithoutHash } = user;
        res.json(userWithoutHash);
    } catch (error) {
        console.error('Me error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
