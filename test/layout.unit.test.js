import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, move, WIDTH, HEIGHT } from '../layout.js';

const overlap = (a, b) => Math.abs(a.x - b.x) < WIDTH && Math.abs(a.y - b.y) < HEIGHT;

test('위치 없는 카드를 겹치지 않게 놓는다', () => {
  const cards = arrange(['A', 'B', 'C', 'D', 'E', 'F'].map((name) => ({ name })));
  cards.forEach((a, i) => cards.slice(i + 1).forEach((b) => assert.ok(!overlap(a, b))));
});

test('있던 위치와 파일 순서는 그대로 두고 빈자리에 놓는다', () => {
  const [b, a] = arrange([{ name: 'B' }, { name: 'A', x: 100, y: 50 }]);
  assert.deepEqual(a, { name: 'A', x: 100, y: 50 });
  assert.equal(b.name, 'B');
  assert.ok(!overlap(a, b));
});

test('카드를 옮기고 보드 밖으로는 나가지 않는다', () => {
  const cards = [{ name: 'A', x: 1, y: 2 }, { name: 'B', x: 3, y: 4 }];
  assert.deepEqual(move(cards, { name: 'A', x: -5, y: 10.4 }), [{ name: 'A', x: 0, y: 10 }, cards[1]]);
});

test('없는 카드나 숫자가 아닌 위치는 거부한다', () => {
  assert.throws(() => move([], { name: 'A', x: 1, y: 1 }), /not found/);
  assert.throws(() => move([{ name: 'A', x: 1, y: 1 }], { name: 'A', x: '1', y: 1 }), /numbers/);
});
