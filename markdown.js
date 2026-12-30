// ## 이름 @x,y   (위치는 생략할 수 있다)
// - 책임
//
// 협력자: A, B
export function parse(text) {
  const cards = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const fail = (why) => { throw new Error(`${i + 1}번째 줄: ${why}`); };
    const card = cards.at(-1);
    let m;
    if ((m = line.match(/^##\s+(.+?)(?:\s+@(.*))?$/))) {
      if (cards.some((c) => c.name === m[1])) fail(`${m[1]} 카드가 이미 있습니다`);
      const at = m[2]?.match(/^(\d+)\s*,\s*(\d+)$/);
      if (m[2] !== undefined && !at) fail(`위치는 @x,y로 씁니다 "${line}"`);
      const spot = at ? { x: Number(at[1]), y: Number(at[2]) } : {};
      cards.push({ name: m[1], ...spot, responsibilities: [], collaborators: [] });
    } else if (card && (m = line.match(/^-\s+(.+)$/))) {
      card.responsibilities.push(m[1]);
    } else if (card && (m = line.match(/^협력자:(.*)$/))) {
      card.collaborators.push(...m[1].split(',').map((v) => v.trim()).filter(Boolean));
    } else {
      fail(`카드 형식이 아닙니다 "${line}"`);
    }
  });
  return cards;
}

export function format(cards) {
  return cards.map(({ name, x, y, responsibilities, collaborators }) => {
    let text = `## ${name}${x === undefined ? '' : ` @${x},${y}`}\n`;
    for (const r of responsibilities) text += `- ${r}\n`;
    if (collaborators.length) text += `\n협력자: ${collaborators.join(', ')}\n`;
    return text;
  }).join('\n');
}
