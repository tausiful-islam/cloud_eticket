import pg from 'pg';
import { config } from '../config.js';

// Every app instance connects to the same shared PostgreSQL database.
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: config.dbPoolMax,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined,
});

// An idle-client error must not crash the process.
pool.on('error', (err) =>
  console.error(JSON.stringify({ level: 'error', msg: 'idle pg client error', err: err.message })),
);
