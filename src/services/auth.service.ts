import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { User } from '../models/types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-prod';
const SALT_ROUNDS = 10;

export class AuthService {
    /**
     * Hashes a plain text password using bcrypt.
     */
    async hashPassword(password: string): Promise<string> {
        return bcrypt.hash(password, SALT_ROUNDS);
    }

    /**
     * Compares a plain text password with a hash.
     */
    async comparePassword(password: string, hash: string): Promise<boolean> {
        return bcrypt.compare(password, hash);
    }

    /**
     * Generates a JWT token for a user.
     */
    generateToken(user: User): string {
        return jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );
    }

    /**
     * Verifies a JWT token.
     */
    verifyToken(token: string): string | jwt.JwtPayload {
        try {
            return jwt.verify(token, JWT_SECRET);
        } catch (error) {
            throw new Error('Invalid token');
        }
    }
}

export const authService = new AuthService();
