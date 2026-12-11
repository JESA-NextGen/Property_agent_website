// Runs the website API (port 4100) and the Vite dev server (port 5180) together.
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const procs = [['api', ['run', 'server']], ['web', ['run', 'client']]].map(([name, args]) => {
  const p = spawn(npm, args, { stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
  const out = (d) => process.stdout.write(String(d).split('\n').filter(Boolean).map((l) => `[${name}] ${l}\n`).join(''));
  p.stdout.on('data', out); p.stderr.on('data', out);
  p.on('exit', (code) => { console.log(`[${name}] exited (${code})`); procs.forEach((x) => x.kill()); process.exit(code ?? 0); });
  return p;
});
process.on('SIGINT', () => { procs.forEach((p) => p.kill()); process.exit(0); });
