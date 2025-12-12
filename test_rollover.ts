import { billingService } from './src/services/billing.service';
import { dbService } from './src/services/db.service';

const run = async () => {
    console.log("Checking rollover...");
    const system = await dbService.getSystemSettings();
    console.log("Current System Settings:", system);

    await billingService.checkAndRunRollover();

    const updatedSystem = await dbService.getSystemSettings();
    console.log("Updated System Settings:", updatedSystem);
};

run();
