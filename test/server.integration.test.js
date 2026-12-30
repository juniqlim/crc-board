import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';
import { parse, format } from '../markdown.js';

async function start(t) {
  const dir = await mkdtemp(join(tmpdir(), 'crc-'));
  const file = join(dir, 'crc.md');
  const server = createApp([file, join(dir, 'next.md')]);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    await rm(dir, { recursive: true });
  });
  const url = `http://127.0.0.1:${server.address().port}`;
  const post = (body, type = 'application/json') =>
    fetch(`${url}/cards`, { method: 'POST', headers: { 'content-type': type }, body: JSON.stringify(body) });
  return { dir, file, url, post };
}
const spot = { x: 24, y: 24 };
const card = { name: 'Order', responsibilities: ['합계 계산'], collaborators: ['Item'] };

test('웹에서 저장하면 파일에 기록된다', async (t) => {
  const { file, url, post } = await start(t);
  assert.deepEqual(await (await fetch(`${url}/cards`)).json(), []);
  assert.equal((await post({ old: null, card })).status, 200);
  assert.deepEqual(parse(await readFile(file, 'utf8')), [{ ...card, ...spot }]);
});

test('에이전트가 파일을 고치면 웹에서 읽힌다', async (t) => {
  const { file, url } = await start(t);
  await writeFile(file, format([card]));
  assert.deepEqual(await (await fetch(`${url}/cards`)).json(), [{ ...card, ...spot }]);
  assert.equal(await readFile(file, 'utf8'), format([card]), '읽기만으로는 파일을 바꾸지 않는다');
});

test('깨진 파일은 덮어쓰지 않는다', async (t) => {
  const { file, url, post } = await start(t);
  await writeFile(file, '메모');
  assert.equal((await fetch(`${url}/cards`)).status, 500);
  assert.equal((await post({ old: null, card })).status, 500);
  assert.equal(await readFile(file, 'utf8'), '메모');
});

test('잘못된 수정은 400, JSON이 아니면 415', async (t) => {
  const { post } = await start(t);
  assert.equal((await post({ old: 'X', card })).status, 400);
  assert.equal((await post({ old: null, card }, 'text/plain')).status, 415);
});

test('화면을 제공한다', async (t) => {
  const { url } = await start(t);
  const res = await fetch(`${url}/board.html`);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(await res.text(), /CRC/);
});

test('화면에 25~200% 배율 슬라이더가 있다', async (t) => {
  const { url } = await start(t);
  const slider = (await (await fetch(`${url}/board.html`)).text()).match(/<input id="zoom"[^>]*>/)?.[0] ?? '';
  assert.match(slider, /type="range"/);
  assert.match(slider, /min="25"/);
  assert.match(slider, /max="200"/);
});

test('옮긴 위치는 같은 파일에 저장되고 이름을 바꿔도 유지된다', async (t) => {
  const { file, url, post } = await start(t);
  await post({ old: null, card });
  const res = await fetch(`${url}/move`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Order', x: 500, y: 300 }),
  });
  assert.equal(res.status, 200);
  await post({ old: 'Order', card: { ...card, name: 'Cart' } });
  assert.match(await readFile(file, 'utf8'), /^## Cart @500,300\n/);
});

test('파일이 여러 개면 나란히 보여주고 서로 섞이지 않는다', async (t) => {
  const { dir, file, url } = await start(t);
  const html = await (await fetch(url)).text();
  assert.match(html, /<html data-server="2"/);

  await fetch(`${url}/cards?board=1`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ old: null, card }),
  });
  assert.deepEqual(parse(await readFile(join(dir, 'next.md'), 'utf8')), [{ ...card, ...spot }]);
  assert.deepEqual(await (await fetch(`${url}/cards?board=0`)).json(), []);
  assert.equal(await (await fetch(`${url}/name?board=1`)).json(), 'next.md');
  assert.equal((await fetch(`${url}/cards?board=2`)).status, 404);
});

test('파일이 하나면 보드를 바로 보여준다', async (t) => {
  const server = createApp(['/없는/crc.md']);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const html = await (await fetch(`http://127.0.0.1:${server.address().port}`)).text();
  assert.match(html, /<html data-server="1"/);
});

test('전체 삭제는 그 보드만 비운다', async (t) => {
  const { dir, file, url, post } = await start(t);
  await post({ old: null, card });
  await writeFile(join(dir, 'next.md'), format([card]));
  const res = await fetch(`${url}/clear?board=0`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
  });
  assert.equal(res.status, 200);
  assert.equal(await readFile(file, 'utf8'), '');
  assert.equal(await readFile(join(dir, 'next.md'), 'utf8'), format([card]));
});

test('화면에 필요한 파일만 제공한다', async (t) => {
  const { url } = await start(t);
  for (const path of ['/shell.js', '/cards.js', '/layout.js', '/markdown.js', '/file-store.js', '/zoom-sync.js']) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('content-type'), /javascript/);
  }
  for (const path of ['/server.js', '/package.json', '/crc.md', '/..%2fpackage.json']) {
    assert.equal((await fetch(url + path)).status, 404, path);
  }
});

test('한글로 쓴 파일은 고쳐도 한글 표기를 유지한다', async (t) => {
  const { file, url, post } = await start(t);
  await writeFile(file, '## A @24,24\n\n협력자: B\n');
  await post({ old: null, card });
  const text = await readFile(file, 'utf8');
  assert.match(text, /^협력자: Item$/m);
  assert.doesNotMatch(text, /Collaborators/);
  assert.equal(await (await fetch(`${url}/text`)).json(), text);
});
