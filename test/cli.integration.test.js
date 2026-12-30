import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// npx는 심볼릭 링크로 실행한다
test('링크로 실행해도 뜨고, 포트가 차 있으면 다음 포트를 쓴다', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'crc-'));
  const link = join(dir, 'crc-board');
  await symlink(fileURLToPath(new URL('../server.js', import.meta.url)), link);
  const children = [];
  t.after(async () => {
    children.forEach((c) => c.kill());
    await rm(dir, { recursive: true });
  });
  const env = { ...process.env };
  delete env.PORT;
  const run = () => new Promise((resolve, reject) => {
    const child = spawn(link, ['a.md'], { cwd: dir, env });
    children.push(child);
    child.stdout.once('data', (d) => resolve(String(d).match(/http:\/\/\S+/)[0]));
    child.once('error', reject);
    child.once('exit', (code) => reject(new Error(`종료 ${code}`)));
  });
  const first = await run();
  const second = await run();
  assert.notEqual(first, second);
  assert.equal((await fetch(second)).status, 200);
});
