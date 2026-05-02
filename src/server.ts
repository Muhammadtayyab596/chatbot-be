import { env } from './config/env';
import app from './app';
import { connectDB } from './config/db';

async function start() {
  await connectDB();
  app.listen(env.PORT, () =>
    console.log(`[${env.NODE_ENV}] Server running on http://localhost:${env.PORT}`),
  );
}

start().catch(err => {
  console.error('Failed to start server', err);
  process.exit(1);
});
