// ## 이름 @x,y   (위치는 생략할 수 있다)
// - 책임
//
// Collaborators: A, B   (협력자: 로 써도 된다)
const COLLABORATORS = /^(협력자|collaborators):(.*)$/i;

// 파일이 쓰던 표기. 저장할 때 그대로 유지한다
export function labelOf(text) {
  const line = text.split(/\r?\n/).find((l) => COLLABORATORS.test(l.trim()));
  return line?.trim().startsWith('협력자') ? '협력자' : 'Collaborators';
}

export function parse(text) {
  const cards = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const fail = (why) => { throw new Error(`Line ${i + 1}: ${why}`); };
    const card = cards.at(-1);
    let m;
    if ((m = line.match(/^##\s+(.+?)(?:\s+@(.*))?$/))) {
      if (cards.some((c) => c.name === m[1])) fail(`${m[1]} already exists`);
      const at = m[2]?.match(/^(\d+)\s*,\s*(\d+)$/);
      if (m[2] !== undefined && !at) fail(`write the position as @x,y in "${line}"`);
      const spot = at ? { x: Number(at[1]), y: Number(at[2]) } : {};
      cards.push({ name: m[1], ...spot, responsibilities: [], collaborators: [] });
    } else if (card && (m = line.match(/^-\s+(.+)$/))) {
      card.responsibilities.push(m[1]);
    } else if (card && (m = line.match(COLLABORATORS))) {
      card.collaborators.push(...m[2].split(',').map((v) => v.trim()).filter(Boolean));
    } else {
      fail(`not in card format: "${line}"`);
    }
  });
  return cards;
}

export function format(cards, label = 'Collaborators') {
  return cards.map(({ name, x, y, responsibilities, collaborators }) => {
    let text = `## ${name}${x === undefined ? '' : ` @${x},${y}`}\n`;
    for (const r of responsibilities) text += `- ${r}\n`;
    if (collaborators.length) text += `\n${label}: ${collaborators.join(', ')}\n`;
    return text;
  }).join('\n');
}
