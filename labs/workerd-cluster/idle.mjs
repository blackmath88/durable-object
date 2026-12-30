// How long may an object be left alone before the number in its memory is gone?
// node idle.mjs > traces/idle.runs.json
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = import.meta.dirname;
const work = mkdtempSync(join(tmpdir(), 'workerd-idle-lab-'));
const project = join(work, 'memory');
mkdirSync(project);
for (const f of ['index.js', 'cloudflare.config.json']) copyFileSync(join(root, 'memory', f), join(project, f));
const port = await new Promise((ok) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
});
const ask = async (name) => (await fetch(`http://127.0.0.1:${port}/${name}`)).json();
const child = spawn(join(root, 'node_modules/.bin/workerd'), ['serve', project, '--data-dir', join(work, 'data'), '-s', `http=127.0.0.1:${port}`],
  { stdio: 'ignore', env: { PATH: process.env.PATH, HOME: work, WORKERD_ESBUILD: join(root, 'node_modules/.bin/esbuild') } });
const gone = new Promise((ok) => child.once('exit', ok));
try {
  for (let i = 0; ; i++) {
    try { await ask('warmup'); break; } catch (e) { if (i > 100) throw e; await sleep(50); }
  }
  // One name per gap, all waiting at the same time.
  const runs = await Promise.all([5, 8, 9, 10, 11, 12, 15].flatMap((seconds) => [1, 2, 3].map(async (round) => {
    const name = `gap-${seconds}-${round}`;
    const before = await ask(name);
    await sleep(seconds * 1000);
    const after = await ask(name);
    return { seconds, round, memoryKept: after.instance === before.instance, field: [before.field, after.field], saved: [before.saved, after.saved] };
  })));
  console.log(JSON.stringify({ recordedAt: new Date().toISOString(), workerd: JSON.parse(readFileSync(join(root, 'node_modules/workerd/package.json'), 'utf8')).version, runs }, null, 1));
} finally {
  child.kill();
  await gone;
  rmSync(work, { recursive: true, force: true });
}
