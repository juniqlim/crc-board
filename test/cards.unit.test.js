import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEdit } from '../cards.js';

const order = { name: 'Order', responsibilities: ['합계 계산'], collaborators: ['Item'] };
const item = { name: 'Item', responsibilities: [], collaborators: [] };

test('카드를 추가한다', () => {
  assert.deepEqual(applyEdit([order], { old: null, card: item }), [order, item]);
});

test('순서를 유지하며 카드를 수정한다', () => {
  const renamed = { ...order, name: 'Cart' };
  assert.deepEqual(applyEdit([order, item], { old: 'Order', card: renamed }), [renamed, item]);
});

test('카드를 삭제한다', () => {
  assert.deepEqual(applyEdit([order, item], { old: 'Order', card: null }), [item]);
});

test('공백과 빈 줄을 정리한다', () => {
  const card = { name: ' Item ', responsibilities: [' 가격 ', ''], collaborators: ['  '] };
  assert.deepEqual(applyEdit([], { old: null, card }), [
    { name: 'Item', responsibilities: ['가격'], collaborators: [] },
  ]);
});

test('빈 이름, 중복 이름, 없는 카드, 잘못된 형식은 거부한다', () => {
  assert.throws(() => applyEdit([], { old: null, card: { ...item, name: ' ' } }), /name/i);
  assert.throws(() => applyEdit([order], { old: null, card: order }), /already exists/);
  assert.throws(() => applyEdit([order, item], { old: 'Item', card: order }), /already exists/);
  assert.throws(() => applyEdit([], { old: 'Order', card: order }), /not found/);
  assert.throws(() => applyEdit([], { old: null, card: { name: 'A', responsibilities: 'x' } }), /array/);
});

test('md 한 줄에 담기도록 줄바꿈을 없애고 협력자는 쉼표로 나눈다', () => {
  const card = { name: 'A\nB', responsibilities: ['일\n## 하기'], collaborators: ['C, D'] };
  assert.deepEqual(applyEdit([], { old: null, card }), [
    { name: 'A B', responsibilities: ['일 ## 하기'], collaborators: ['C', 'D'] },
  ]);
});

test('위치를 주면 쓰고, 안 주면 있던 위치를 유지한다', () => {
  const placed = { ...item, x: 10, y: 20 };
  assert.deepEqual(applyEdit([], { old: null, card: { ...item, x: 10.2, y: 20 } }), [placed]);
  assert.deepEqual(applyEdit([placed], { old: 'Item', card: { ...item, name: 'Product' } }), [{ ...placed, name: 'Product' }]);
});

test('위치 표시와 헷갈리는 이름은 거부한다', () => {
  assert.throws(() => applyEdit([], { old: null, card: { ...item, name: 'A @1,2' } }), /@/);
});
