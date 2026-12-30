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
  assert.throws(() => applyEdit([], { old: null, card: { ...item, name: ' ' } }), /이름/);
  assert.throws(() => applyEdit([order], { old: null, card: order }), /이미/);
  assert.throws(() => applyEdit([order, item], { old: 'Item', card: order }), /이미/);
  assert.throws(() => applyEdit([], { old: 'Order', card: order }), /없/);
  assert.throws(() => applyEdit([], { old: null, card: { name: 'A', responsibilities: 'x' } }), /배열/);
});
