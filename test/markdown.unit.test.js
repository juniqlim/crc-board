import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, format, labelOf } from '../markdown.js';

const cards = [
  { name: 'Order', responsibilities: ['항목을 안다', '총액을 계산한다'], collaborators: ['OrderLine', 'Payment'] },
  { name: 'Product', responsibilities: [], collaborators: [] },
];
const text = `## Order
- 항목을 안다
- 총액을 계산한다

Collaborators: OrderLine, Payment

## Product
`;

test('카드를 md로 쓴다', () => assert.equal(format(cards), text));
test('md에서 카드를 읽는다', () => assert.deepEqual(parse(text), cards));
test('빈 파일은 카드가 없는 것이다', () => {
  assert.deepEqual(parse(''), []);
  assert.equal(format([]), '');
});
test('CRLF와 불필요한 공백을 허용한다', () => {
  assert.deepEqual(parse('##  A \r\n-  일 \r\n협력자:  B ,, C\r\n'), [
    { name: 'A', responsibilities: ['일'], collaborators: ['B', 'C'] },
  ]);
});
test('형식에 없는 줄은 줄 번호와 함께 거부한다', () => {
  assert.throws(() => parse('## A\n메모'), /Line 2/);
  assert.throws(() => parse('- 카드 밖의 책임'), /Line 1/);
});
test('중복 이름은 거부한다', () => assert.throws(() => parse('## A\n## A'), /Line 2.*already exists/));

test('이름 뒤 @x,y가 카드 위치다', () => {
  const placed = [{ name: 'Order Line', x: 24, y: 300, responsibilities: [], collaborators: [] }];
  assert.equal(format(placed), '## Order Line @24,300\n');
  assert.deepEqual(parse('## Order Line @24,300\n'), placed);
  assert.deepEqual(parse('## Order Line  @24, 300'), placed);
});
test('잘못된 위치는 이름으로 삼키지 않고 거부한다', () => {
  assert.throws(() => parse('## A @왼쪽'), /Line 1.*@x,y/);
  assert.throws(() => parse('## A @-5,10'), /Line 1.*@x,y/);
});

test('협력자는 한글과 영어 표기를 모두 읽는다', () => {
  for (const label of ['협력자', 'Collaborators', 'collaborators']) {
    assert.deepEqual(parse(`## A\n${label}: B, C`)[0].collaborators, ['B', 'C'], label);
  }
});
test('파일이 쓰던 표기를 알아낸다', () => {
  assert.equal(labelOf('## A\n협력자: B\n'), '협력자');
  assert.equal(labelOf('## A\n- 협력자: 를 관리한다\nCollaborators: B\n'), 'Collaborators');
  assert.equal(labelOf(''), 'Collaborators');
  assert.match(format([{ name: 'A', responsibilities: [], collaborators: ['B'] }], '협력자'), /^협력자: B$/m);
});
