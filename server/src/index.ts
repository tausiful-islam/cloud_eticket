import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './database/pool.js';
import { log } from './logger.js';

const server = createApp().listen(config.port, () => {
  log.info('server listening', { port: config.port, env: config.nodeEnv });
});

let shuttingDown = false;
function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  log.info('shutting down', { signal });
  setTimeout(() => process.exit(1), 10_000).unref(); // hard stop if connections will not drain
  server.close(async () => {
    await pool.end().catch(() => {});
    log.info('shutdown complete');
    process.exit(0);
  });
  server.closeIdleConnections();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
