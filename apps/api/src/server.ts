import { createApp } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/index.js';

const app = createApp();

const server = app.listen(env.API_PORT, () => {
  console.log(`TaskBoard API listening on http://localhost:${env.API_PORT}`);
});

function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
