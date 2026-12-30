// Records Cloudflare's counter with two names across a restart, and what the two files hold before and after.
// node names.mjs > traces/names.replay.json
import { spawn, execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { arch, platform, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as sleep } from 'node:timers/promises';
import { deserialize } from 'node:v8';

const root = import.meta.dirname;
const workerd = join(root, 'node_modules/.bin/workerd');
const work = mkdtempSync(join(tmpdir(), 'workerd-names-lab-'));
const project = join(work, 'counter');
const data = join(work, 'data');
mkdirSync(project);
for (const f of ['index.js', 'cloudflare.config.json']) copyFileSync(join(root, 'counter', f), join(project, f));
const port = await new Promise((ok) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
});
const recordedAt = new Date();
const moments = [];
const zero = performance.now();
const add = (kind, fields) => moments.push({ tMs: Math.round(performance.now() - zero), kind, ...fields });
let child;

async function start() {
  child = spawn(workerd, ['serve', project, '--data-dir', data, '-s', `http=127.0.0.1:${port}`],
    { stdio: 'ignore', env: { PATH: process.env.PATH, HOME: work, WORKERD_ESBUILD: join(root, 'node_modules/.bin/esbuild') } });
  child.gone = new Promise((ok) => child.once('exit', (code, signal) => ok({ code, signal })));
  // Only a TCP connection, so that no object is created by asking whether it runs.
  for (let i = 0; i < 100; i++) {
    const open = await new Promise((ok) => {
      const s = connect(port, '127.0.0.1', () => { s.destroy(); ok(true); }).on('error', () => ok(false));
    });
    if (open) return add('started');
    await sleep(50);
  }
  throw new Error('workerd did not start');
}
async function ask(name) {
  const { count } = await (await fetch(`http://127.0.0.1:${port}/${name}`)).json();
  add('answer', { name, count });
}
async function stop() {
  child.kill('SIGINT');
  add('exit', await child.gone);
  const dir = join(data, 'counter-Counter');
  add('files', {
    files: readdirSync(dir).filter((f) => /^[0-9a-f]{64}\.sqlite$/.test(f)).sort().map((file) => {
      const db = new DatabaseSync(join(dir, file));
      const rows = db.prepare('SELECT key, value FROM _cf_KV').all().map((r) => ({ key: r.key, value: deserialize(r.value) }));
      db.close();
      return { file, rows };
    }),
  });
}

try {
  await start();
  for (const name of ['alice', 'alice', 'bob']) await ask(name);
  await stop();
  await start();
  await ask('alice');
  await stop();
  console.log(JSON.stringify({
    schema: 1, kind: 'recorded', experiment: 'names', recordedAt: recordedAt.toISOString(),
    platform: { os: platform(), arch: arch(), kernel: release(), node: process.version },
    workerd: {
      package: JSON.parse(readFileSync(join(root, 'node_modules/workerd/package.json'), 'utf8')).version,
      version: execFileSync(workerd, ['--version'], { encoding: 'utf8' }).trim(),
    },
    setting: 'One workerd process on one computer, stopped and started again with the same data directory.',
    moments,
  }, null, 1));
} finally {
  if (child?.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await child.gone; }
  rmSync(work, { recursive: true, force: true });
}
