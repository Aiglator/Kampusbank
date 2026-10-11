import { app } from './app.ts';
import { env } from './config/env.ts';

app.listen(env.K_BACK_PORT, () => {
    console.log(`API Kampusbank sur http://localhost:${env.K_BACK_PORT}/api`);
});
