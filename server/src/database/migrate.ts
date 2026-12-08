import fs from 'node:fs';
import path from 'node:path';
import { pool } from './pool.js';
import { log } from '../logger.js';

// Run explicitly as a deployment step: `npm run db:migrate`. NEVER on app start.
const dir = path.resolve(import.meta.dirname, '../../../database/migrations');

async function main() {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const done = new Set((await pool.query('SELECT filename FROM schema_migrations')).rows.map((r) => r.filename));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (done.has(file)) {
      log.info('migration already applied', { file });
      continue;
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(fs.readFileSync(path.join(dir, file), 'utf8'));
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');
      log.info('migration applied', { file });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

main()
  .catch((err) => {
    log.error('migration failed', { err: String(err) });
    process.exitCode = 1;
  })
  .finally(() => pool.end());
