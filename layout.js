// 워드 커닝햄이 쓴 4x6인치 인덱스 카드 비율. index.html의 .card 크기와 같아야 한다
export const WIDTH = 300;
export const HEIGHT = 200;
const GAP = 24;
const COLUMNS = 4;

export function position({ x, y }) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('x and y must be numbers');
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

function freeSpot(taken) {
  for (let i = 0; ; i++) {
    const x = GAP + (i % COLUMNS) * (WIDTH + GAP);
    const y = GAP + Math.floor(i / COLUMNS) * (HEIGHT + GAP);
    if (!taken.some((s) => Math.abs(s.x - x) < WIDTH && Math.abs(s.y - y) < HEIGHT)) return { x, y };
  }
}

// 위치가 없는 카드를 빈자리에 놓는다
export function arrange(cards) {
  const taken = cards.filter((c) => c.x !== undefined);
  return cards.map((card) => {
    if (card.x !== undefined) return card;
    const spot = freeSpot(taken);
    taken.push(spot);
    return { ...card, ...spot };
  });
}

export function move(cards, { name, x, y }) {
  if (!cards.some((c) => c.name === name)) throw new Error(`Card not found: ${name}`);
  const spot = position({ x, y });
  return cards.map((c) => (c.name === name ? { ...c, ...spot } : c));
}
