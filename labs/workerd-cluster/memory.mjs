// Records what one workerd process forgets and what it keeps: node memory.mjs > traces/memory.replay.json
// The counter in memory/ has a plain class field beside its saved count, and an id that is new for every instance.
import { spawn, execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { arch, platform, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as sleep } from 'node:timers/promises';
import { deserialize } from 'node:v8';

const root = import.meta.dirname;
const workerd = join(root, 'node_modules/.bin/workerd');
const work = mkdtempSync(join(tmpdir(), 'workerd-memory-lab-'));
const project = join(work, 'memory');
const data = join(work, 'data');
mkdirSync(project);
for (const f of ['index.js', 'cloudflare.config.json']) copyFileSync(join(root, 'memory', f), join(project, f));
const port = await new Promise((ok) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
});
const url = `http://127.0.0.1:${port}/`;
const recordedAt = new Date();
const moments = [];
let child;
let zero = performance.now();
const add = (kind, fields) => moments.push({ tMs: Math.round(performance.now() - zero), kind, ...fields });

async function start() {
  child = spawn(workerd, ['serve', project, '--data-dir', data, '-s', `http=127.0.0.1:${port}`],
    { stdio: 'ignore', env: { PATH: process.env.PATH, HOME: work, WORKERD_ESBUILD: join(root, 'node_modules/.bin/esbuild') } });
  child.gone = new Promise((ok) => child.once('exit', (code, signal) => ok({ code, signal })));
  for (let i = 0; i < 100; i++) {
    try { await (await fetch(url + 'warmup')).text(); return; } catch { await sleep(50); }
  }
  throw new Error('workerd did not start');
}
async function ask(name) {
  add('ask', { name });
  const { saved, field, instance } = await (await fetch(url + name)).json();
  add('answer', { name, saved, field, instance });
}
async function stop(signal) {
  add('signal', { signal });
  child.kill(signal);
  add('exit', await child.gone);
}

try {
  await start();
  zero = performance.now();
  await ask('alice'); await ask('alice'); await ask('bob');
  await sleep(12_000);
  add('idle', { seconds: 12 });
  await ask('alice');
  await stop('SIGKILL');
  await start();
  add('started');
  await ask('alice');
  await stop('SIGTERM');
  const dir = join(data, 'memory-Counter');
  const files = readdirSync(dir).filter((f) => /^[0-9a-f]{64}\.sqlite$/.test(f)).map((file) => {
    const db = new DatabaseSync(join(dir, file));
    const rows = db.prepare('SELECT key, value FROM _cf_KV').all()
      .map(({ key, value }) => ({ key, hex: Buffer.from(value).toString('hex'), value: deserialize(value) }));
    const schema = db.prepare('SELECT sql FROM sqlite_master').all().map((r) => r.sql.replace(/\s+/g, ' '));
    db.close();
    return { file, schema, rows };
  });
  console.log(JSON.stringify({
    schema: 1, kind: 'recorded', experiment: 'memory', recordedAt: recordedAt.toISOString(),
    platform: { os: platform(), arch: arch(), kernel: release(), node: process.version },
    workerd: {
      package: JSON.parse(readFileSync(join(root, 'node_modules/workerd/package.json'), 'utf8')).version,
      version: execFileSync(workerd, ['--version'], { encoding: 'utf8' }).trim(),
    },
    setting: 'One workerd process on one computer, its databases on local disk. "warmup" is the name used to see that it started.',
    moments, files,
  }, null, 1));
} finally {
  if (child?.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await child.gone; }
  rmSync(work, { recursive: true, force: true });
}
