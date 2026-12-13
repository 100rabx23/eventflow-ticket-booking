import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function startServer() {
  try {
    await prisma.$connect();
    app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
