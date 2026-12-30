import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, move, rename, WIDTH, HEIGHT } from '../layout.js';

const overlap = (a, b) => Math.abs(a.x - b.x) < WIDTH && Math.abs(a.y - b.y) < HEIGHT;

test('위치 없는 카드를 겹치지 않게 놓는다', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F'];
  const spots = Object.values(arrange({}, names));
  assert.equal(spots.length, 6);
  spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => assert.ok(!overlap(a, b))));
});

test('있던 위치는 그대로 두고 빈자리에 놓는다', () => {
  const layout = arrange({ A: { x: 100, y: 50 } }, ['B', 'A']);
  assert.deepEqual(layout.A, { x: 100, y: 50 });
  assert.ok(!overlap(layout.A, layout.B));
});

test('없어진 카드의 위치는 버린다', () => {
  assert.deepEqual(arrange({ A: { x: 1, y: 2 }, B: { x: 3, y: 4 } }, ['A']), { A: { x: 1, y: 2 } });
});

test('옮긴 카드는 맨 위(마지막 순서)로 오고 보드 밖으로 나가지 않는다', () => {
  const layout = move({ A: { x: 1, y: 2 }, B: { x: 3, y: 4 } }, { name: 'A', x: -5, y: 10.4 });
  assert.deepEqual(Object.entries(layout), [['B', { x: 3, y: 4 }], ['A', { x: 0, y: 10 }]]);
});

test('없는 카드나 숫자가 아닌 위치는 거부한다', () => {
  assert.throws(() => move({}, { name: 'A', x: 1, y: 1 }), /없/);
  assert.throws(() => move({ A: { x: 1, y: 1 } }, { name: 'A', x: '1', y: 1 }), /숫자/);
});

test('이름을 바꿔도 위치를 유지한다', () => {
  assert.deepEqual(rename({ A: { x: 1, y: 2 } }, 'A', 'B'), { B: { x: 1, y: 2 } });
});
