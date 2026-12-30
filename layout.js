// 워드 커닝햄이 쓴 4x6인치 인덱스 카드 비율. index.html의 .card 크기와 같아야 한다
export const WIDTH = 300;
export const HEIGHT = 200;
const GAP = 24;
const COLUMNS = 4;

function freeSpot(spots) {
  for (let i = 0; ; i++) {
    const x = GAP + (i % COLUMNS) * (WIDTH + GAP);
    const y = GAP + Math.floor(i / COLUMNS) * (HEIGHT + GAP);
    if (!spots.some((s) => Math.abs(s.x - x) < WIDTH && Math.abs(s.y - y) < HEIGHT)) return { x, y };
  }
}

// layout은 { 카드이름: { x, y } }이고, 뒤에 있을수록 위에 쌓인다
export function arrange(layout, names) {
  const entries = Object.entries(layout).filter(([name]) => names.includes(name));
  for (const name of names) {
    if (!entries.some(([n]) => n === name)) entries.push([name, freeSpot(entries.map(([, s]) => s))]);
  }
  return Object.fromEntries(entries);
}

export function move(layout, { name, x, y }) {
  if (!Object.hasOwn(layout, name)) throw new Error(`${name} 카드가 없습니다`);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('위치는 숫자여야 합니다');
  const others = Object.entries(layout).filter(([n]) => n !== name);
  return Object.fromEntries([...others, [name, { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) }]]);
}

export function rename(layout, old, name) {
  return Object.fromEntries(Object.entries(layout).map(([n, spot]) => [n === old ? name : n, spot]));
}
