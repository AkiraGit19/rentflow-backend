import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import router from './routes/index.js';
import { dbService } from './services/db.service.js';
import { billingService } from './services/billing.service.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api', router);

app.get('/ping', (req, res) => {
    res.send('pong');
});

const startServer = async () => {
    try {
        // Initialize DB (seed if empty)
        await dbService.readData(); // This triggers ensureDbExists
        console.log('Database initialized');

        // Automatic Billing Rollover Check
        await billingService.checkAndRunRollover();

        app.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
    }
    // Force restart for rollover test
};

startServer();