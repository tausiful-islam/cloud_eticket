// Runs API (tsx watch) and Vite dev server together. No extra dependency needed.
import { spawn } from 'node:child_process';
const run = (name, args) => {
  const p = spawn('npm', args, { stdio: 'inherit', shell: true });
  p.on('exit', (code) => { console.log(`[${name}] exited (${code})`); process.exit(code ?? 0); });
  return p;
};
const procs = [run('server', ['--prefix', 'server', 'run', 'dev']), run('client', ['--prefix', 'client', 'run', 'dev'])];
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => procs.forEach((p) => p.kill()));
