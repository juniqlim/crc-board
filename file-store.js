import { applyEdit } from './cards.js';
import { arrange, move } from './layout.js';
import { format, parse } from './markdown.js';

// 서버 없이 브라우저가 고른 파일을 직접 읽고 쓴다. server.js의 주소와 같은 이름을 쓴다
export function fileStore(handle) {
  const load = async () => arrange(parse(await (await handle.getFile()).text()));
  const changes = { '/cards': applyEdit, '/move': move, '/clear': () => [] };

  return async (path, data) => {
    if (path === '/name') return handle.name;
    if (!data) return load();

    const next = arrange(changes[path](await load(), data));
    const mode = { mode: 'readwrite' };
    if (await handle.queryPermission(mode) !== 'granted' && await handle.requestPermission(mode) !== 'granted') {
      throw new Error('파일을 저장할 권한이 없습니다');
    }
    const out = await handle.createWritable();
    await out.write(format(next));
    await out.close();
    return next;
  };
}

// 파일을 고르기 전에 쓰는 보드. 파일 핸들처럼 동작하고 이 브라우저에만 남는다
export function tempHandle(storage, slot = 0) {
  const key = slot ? `board-${slot}` : 'board';
  return {
    name: '임시 보드',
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
