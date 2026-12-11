import app from './app.js';
import env, { validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';

async function startServer() {
  validateEnv();
  await connectDB();

  app.listen(env.port, () => {
    console.log(`SmartServe API server listening on port ${env.port} (${env.nodeEnv})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
