import fs from 'node:fs';
import path from 'node:path';
import { pool } from './pool.js';
import { log } from '../logger.js';

const dir = path.resolve(import.meta.dirname, '../../../database/seeds');

async function main() {
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    await pool.query(fs.readFileSync(path.join(dir, file), 'utf8')); // seeds are idempotent
    log.info('seed applied', { file });
  }
  const { rows } = await pool.query(
    `SELECT (SELECT count(*) FROM demo_users)::int AS users,
            (SELECT count(*) FROM events)::int AS events,
            (SELECT count(*) FROM seats)::int AS seats`,
  );
  log.info('seed totals', rows[0]);
}

main()
  .catch((err) => {
    log.error('seed failed', { err: String(err) });
    process.exitCode = 1;
  })
  .finally(() => pool.end());
