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
