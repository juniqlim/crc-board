import test from 'node:test';
import assert from 'node:assert/strict';
import { fileStore, tempHandle } from '../file-store.js';

// 브라우저 FileSystemFileHandle 흉내
function fakeHandle(text, permission = 'granted') {
  return {
    name: 'crc.md',
    text,
    async getFile() { return { text: async () => this.text }; },
    async queryPermission() { return permission; },
    async requestPermission() { return permission; },
    async createWritable() {
      let next = '';
      return { write: async (t) => { next = t; }, close: async () => { this.text = next; } };
    },
  };
}
const card = { name: 'Order', responsibilities: ['합계 계산'], collaborators: ['Item'] };

test('파일의 카드를 읽고 빈자리에 놓는다', async () => {
  const handle = fakeHandle('## A\n- 일\n');
  const request = fileStore(handle);
  assert.equal(await request('/name'), 'crc.md');
  assert.deepEqual(await request('/cards'), [{ name: 'A', responsibilities: ['일'], collaborators: [], x: 24, y: 24 }]);
  assert.equal(handle.text, '## A\n- 일\n');
});

test('추가와 이동을 파일에 쓴다', async () => {
  const handle = fakeHandle('');
  const request = fileStore(handle);
  await request('/cards', { old: null, card });
  await request('/move', { name: 'Order', x: 500, y: 300 });
  assert.equal(handle.text, '## Order @500,300\n- 합계 계산\n\nCollaborators: Item\n');
});

test('깨진 파일이나 권한이 없는 파일은 쓰지 않는다', async () => {
  const broken = fakeHandle('메모');
  await assert.rejects(fileStore(broken)('/cards', { old: null, card }), /Line 1/);
  assert.equal(broken.text, '메모');
  const denied = fakeHandle('', 'denied');
  await assert.rejects(fileStore(denied)('/cards', { old: null, card }), /permission/i);
  assert.equal(denied.text, '');
});

test('전체 삭제는 파일을 비운다', async () => {
  const handle = fakeHandle('## A\n\n## B\n');
  assert.deepEqual(await fileStore(handle)('/clear', {}), []);
  assert.equal(handle.text, '');
});

test('임시 보드는 파일 없이 시작하고 다시 열어도 남는다', async () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  assert.deepEqual(await fileStore(tempHandle(storage))('/cards'), []);
  await fileStore(tempHandle(storage))('/cards', { old: null, card });
  assert.equal((await fileStore(tempHandle(storage))('/cards'))[0].name, 'Order');

  assert.deepEqual(await fileStore(tempHandle(storage, 1))('/cards'), [], '분할한 임시 보드는 따로 저장된다');
  tempHandle(storage).clear();
  assert.deepEqual(await fileStore(tempHandle(storage))('/cards'), []);
});

test('한글로 쓴 파일은 고쳐도 한글 표기를 유지한다', async () => {
  const text = '## A @24,24\n\n협력자: B\n';
  const handle = fakeHandle(text);
  const request = fileStore(handle);
  assert.equal(await request('/text'), text);
  await request('/move', { name: 'A', x: 30, y: 24 });
  assert.equal(handle.text, '## A @30,24\n\n협력자: B\n');
});
