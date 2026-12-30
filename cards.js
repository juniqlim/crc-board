import { position } from './layout.js';

// crc.md에서는 항목 하나가 한 줄이다
export const oneLine = (text) => text.trim().replace(/\s+/g, ' ');

function lines(value, label) {
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
    throw new Error(`${label}은(는) 문자열 배열이어야 합니다`);
  }
  return value.map(oneLine).filter(Boolean);
}

function normalize(card, before) {
  const name = typeof card?.name === 'string' ? oneLine(card.name) : '';
  if (!name) throw new Error('이름이 필요합니다');
  if (/\s@/.test(name)) throw new Error('이름에 " @"는 쓸 수 없습니다. 위치 표시와 헷갈립니다');
  const { x, y } = card.x === undefined && before ? before : card;
  return {
    name,
    ...(x === undefined ? {} : position({ x, y })),
    responsibilities: lines(card.responsibilities, '책임'),
    collaborators: lines(card.collaborators, '협력자').flatMap((v) => v.split(',')).map(oneLine).filter(Boolean),
  };
}

// old가 null이면 추가, card가 null이면 삭제, 둘 다 있으면 수정
export function applyEdit(cards, { old, card }) {
  const index = old === null ? cards.length : cards.findIndex((c) => c.name === old);
  if (index === -1) throw new Error(`${old} 카드가 없습니다`);
  if (card === null) return cards.filter((_, i) => i !== index);

  const next = normalize(card, cards[index]);
  if (cards.some((c, i) => i !== index && c.name === next.name)) {
    throw new Error(`${next.name} 카드가 이미 있습니다`);
  }
  return [...cards.slice(0, index), next, ...cards.slice(index + 1)];
}
