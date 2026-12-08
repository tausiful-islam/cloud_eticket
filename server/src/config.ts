import os from 'node:os';
import path from 'node:path';

function fatal(msg: string): never {
  console.error(JSON.stringify({ level: 'fatal', msg }));
  process.exit(1);
}

function required(name: string): string {
  const v = process.env[name];
  if (!v) fatal(`Missing required env var ${name}`);
  return v;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const jwtSecret = required('JWT_SECRET');
if (nodeEnv === 'production' && jwtSecret.length < 32) {
  fatal('JWT_SECRET must be at least 32 characters in production');
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  nodeEnv,
  databaseUrl: required('DATABASE_URL'),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  dbPoolMax: Number(process.env.DB_POOL_MAX ?? 10),
  jwtSecret,
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  instanceLabel: process.env.APP_INSTANCE_LABEL || os.hostname(),
  // Built React app, served by Express in production (server/dist -> ../../client/dist).
  clientDist: process.env.CLIENT_DIST ?? path.resolve(import.meta.dirname, '../../client/dist'),
};
