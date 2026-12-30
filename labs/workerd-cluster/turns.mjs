// Records two callers asking one object at the same moment, with and without a pause between read and write.
// node turns.mjs > traces/turns.replay.json
import { spawn, execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { arch, platform, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = import.meta.dirname;
const workerd = join(root, 'node_modules/.bin/workerd');
const work = mkdtempSync(join(tmpdir(), 'workerd-turns-lab-'));
const project = join(work, 'turns');
mkdirSync(project);
for (const f of ['index.js', 'cloudflare.config.json']) copyFileSync(join(root, 'turns', f), join(project, f));
const port = await new Promise((ok) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
});
const call = async (name, method) => (await fetch(`http://127.0.0.1:${port}/${name}?do=${method}`)).json();
const recordedAt = new Date();
const child = spawn(workerd, ['serve', project, '--data-dir', join(work, 'data'), '-s', `http=127.0.0.1:${port}`],
  { stdio: 'ignore', env: { PATH: process.env.PATH, HOME: work, WORKERD_ESBUILD: join(root, 'node_modules/.bin/esbuild') } });
const gone = new Promise((ok) => child.once('exit', ok));
try {
  for (let i = 0; ; i++) {
    try { await call('warmup', 'read'); break; } catch (e) { if (i > 100) throw e; await sleep(50); }
  }
  const runs = [];
  for (const [method, pause] of [['increment', false], ['incrementWithPause', true]]) {
    for (let round = 1; round <= 5; round++) {
      const name = `${method}-${round}`;
      const replies = await Promise.all(['A', 'B'].map(async (caller) => ({ caller, ...(await call(name, method)) })));
      runs.push({ method, pause, round, replies, finalCount: await call(name, 'read') });
    }
  }
  console.log(JSON.stringify({
    schema: 1, kind: 'recorded', experiment: 'turns', recordedAt: recordedAt.toISOString(),
    platform: { os: platform(), arch: arch(), kernel: release(), node: process.version },
    workerd: {
      package: JSON.parse(readFileSync(join(root, 'node_modules/workerd/package.json'), 'utf8')).version,
      version: execFileSync(workerd, ['--version'], { encoding: 'utf8' }).trim(),
    },
    setting: 'One workerd process. incrementWithPause is our variant and not in the published counter: it waits 300 ms on a timer between reading and writing.',
    runs,
  }, null, 1));
} finally {
  child.kill();
  await gone;
  rmSync(work, { recursive: true, force: true });
}
