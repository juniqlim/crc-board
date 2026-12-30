import test from 'node:test';
import assert from 'node:assert/strict';
import { zoomSync } from '../zoom-sync.js';

// 브라우저처럼 값이 바뀌면 다른 창에만, 나중에 storage 이벤트를 보낸다
function browser(count) {
  let stored = null;
  const events = [];
  const windows = Array.from({ length: count }, () => {
    const win = { zoom: '100' };
    win.sync = zoomSync({
      getItem: () => stored,
      setItem: (key, value) => {
        if (stored === String(value)) return;
        stored = String(value);
        for (const to of windows) if (to !== win) events.push({ to, key, newValue: stored });
      },
    }, (value) => { win.zoom = value; });
    return win;
  });
  const deliver = (limit = 100) => {
    let n = 0;
    for (; events.length && n < limit; n++) {
      const { to, ...event } = events.shift();
      to.sync.receive(event);
    }
    return n;
  };
  return { windows, deliver };
}

test('빠르게 조절해도 보드끼리 배율을 주고받으며 폭주하지 않는다', () => {
  const { windows: [a, b], deliver } = browser(2);
  for (const value of ['101', '102', '103']) {
    a.zoom = value;
    a.sync.save(value);
  }
  assert.equal(deliver(), 3);
  assert.equal(a.zoom, '103');
  assert.equal(b.zoom, '103');
});

test('저장한 배율을 불러오고, 없으면 100이다', () => {
  const { windows: [a, b] } = browser(2);
  assert.equal(a.sync.load(), '100');
  a.sync.save('50');
  assert.equal(b.sync.load(), '50');
});

test('배율이 아닌 변경은 무시한다', () => {
  const { windows: [a] } = browser(1);
  a.sync.receive({ key: 'board-0', newValue: '30' });
  a.sync.receive({ key: 'zoom', newValue: null });
  assert.equal(a.zoom, '100');
});
