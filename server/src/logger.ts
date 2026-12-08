import { config } from './config.js';

// One JSON object per line on stdout/stderr (CloudWatch / journald friendly).
function write(level: string, msg: string, extra: Record<string, unknown> = {}) {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, msg, instance: config.instanceLabel, ...extra });
  (level === 'error' ? console.error : console.log)(line);
}

export const log = {
  info: (msg: string, extra?: Record<string, unknown>) => write('info', msg, extra),
  error: (msg: string, extra?: Record<string, unknown>) => write('error', msg, extra),
};
