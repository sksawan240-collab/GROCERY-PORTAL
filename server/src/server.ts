import http from 'http';
import { app } from './app';
import { env } from './config/env';
import { connectDB } from './config/db';
import { seedInitialData } from './services/seedService';
import { initSocket } from './utils/socket';

async function bootstrap(): Promise<void> {
  await connectDB();
  await seedInitialData();

  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.port, () => {
    console.log(`GreenCart server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
