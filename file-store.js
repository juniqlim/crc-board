import { applyEdit } from './cards.js';
import { arrange, move } from './layout.js';
import { format, labelOf, parse } from './markdown.js';

// 서버 없이 브라우저가 고른 파일을 직접 읽고 쓴다. server.js의 주소와 같은 이름을 쓴다
export function fileStore(handle) {
  const read = async () => (await handle.getFile()).text();
  const changes = { '/cards': applyEdit, '/move': move, '/clear': () => [] };

  return async (path, data) => {
    if (path === '/name') return handle.name;
    const text = await read();
    const cards = arrange(parse(text));
    if (path === '/text') return format(cards, labelOf(text));
    if (!data) return cards;

    const next = arrange(changes[path](cards, data));
    const mode = { mode: 'readwrite' };
    if (await handle.queryPermission(mode) !== 'granted' && await handle.requestPermission(mode) !== 'granted') {
      throw new Error('No permission to save the file');
    }
    const out = await handle.createWritable();
    await out.write(format(next, labelOf(text)));
    await out.close();
    return next;
  };
}

// 파일을 고르기 전에 쓰는 보드. 파일 핸들처럼 동작하고 이 브라우저에만 남는다
export function tempHandle(storage, slot = 0) {
  const key = slot ? `board-${slot}` : 'board';
  return {
    name: 'Untitled',
    slot,
    clear: () => storage.removeItem(key),
    getFile: async () => ({ text: async () => storage.getItem(key) ?? '' }),
    queryPermission: async () => 'granted',
    createWritable: async () => ({
      write: async (text) => storage.setItem(key, text),
      close: async () => {},
    }),
  };
}
