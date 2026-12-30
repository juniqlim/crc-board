import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';

async function start(t) {
  const dir = await mkdtemp(join(tmpdir(), 'crc-'));
  const file = join(dir, 'crc.json');
  const server = createApp(file);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    await rm(dir, { recursive: true });
  });
  const url = `http://127.0.0.1:${server.address().port}`;
  const post = (body, type = 'application/json') =>
    fetch(`${url}/cards`, { method: 'POST', headers: { 'content-type': type }, body: JSON.stringify(body) });
  return { file, url, post };
}
const card = { name: 'Order', responsibilities: ['합계 계산'], collaborators: ['Item'] };

test('웹에서 저장하면 파일에 기록된다', async (t) => {
  const { file, url, post } = await start(t);
  assert.deepEqual(await (await fetch(`${url}/cards`)).json(), []);
  assert.equal((await post({ old: null, card })).status, 200);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), [card]);
});

test('에이전트가 파일을 고치면 웹에서 읽힌다', async (t) => {
  const { file, url } = await start(t);
  await writeFile(file, JSON.stringify([card]));
  assert.deepEqual(await (await fetch(`${url}/cards`)).json(), [card]);
});

test('깨진 파일은 덮어쓰지 않는다', async (t) => {
  const { file, url, post } = await start(t);
  await writeFile(file, '[{');
  assert.equal((await fetch(`${url}/cards`)).status, 500);
  assert.equal((await post({ old: null, card })).status, 500);
  assert.equal(await readFile(file, 'utf8'), '[{');
});

test('잘못된 수정은 400, JSON이 아니면 415', async (t) => {
  const { post } = await start(t);
  assert.equal((await post({ old: 'X', card })).status, 400);
  assert.equal((await post({ old: null, card }, 'text/plain')).status, 415);
});

test('화면을 제공한다', async (t) => {
  const { url } = await start(t);
  const res = await fetch(url);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(await res.text(), /CRC/);
});
