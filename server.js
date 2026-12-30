import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { applyEdit } from './cards.js';
import { arrange, move } from './layout.js';
import { format, parse } from './markdown.js';

const page = new URL('./index.html', import.meta.url);

function load(file) {
  if (!existsSync(file)) return [];
  try {
    return arrange(parse(readFileSync(file, 'utf8')));
  } catch (e) {
    throw new Error(`${file}을 읽을 수 없습니다: ${e.message}`);
  }
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function createApp(file) {
  const update = (change) => (body) => {
    const cards = load(file);
    const next = arrange(attempt(() => change(cards, body)));
    writeFileSync(file, format(next));
    return next;
  };
  const routes = {
    'GET /cards': () => load(file),
    'POST /cards': update(applyEdit),
    'POST /move': update(move),
  };

  return createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(readFileSync(page));
    }
    const key = `${req.method} ${req.url}`;
    if (!Object.hasOwn(routes, key)) return send(404, { error: '없는 주소입니다' });

    let body;
    if (req.method === 'POST') {
      // 다른 사이트가 폼으로 보내는 요청을 막는다
      if (!req.headers['content-type']?.startsWith('application/json')) {
        return send(415, { error: 'application/json만 받습니다' });
      }
      try {
        body = await readJson(req);
      } catch {
        return send(400, { error: '잘못된 JSON입니다' });
      }
    }
    try {
      send(200, routes[key](body));
    } catch (e) {
      send(e.status ?? 500, { error: e.message });
    }
  });
}

// 요청 내용이 잘못된 오류는 400으로 구분한다
function attempt(fn) {
  try {
    return fn();
  } catch (e) {
    throw Object.assign(new Error(e.message), { status: 400 });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = resolve(process.argv[2] ?? 'crc.md');
  const port = Number(process.env.PORT ?? 4747);
  createApp(file).listen(port, '127.0.0.1', () => {
    console.log(`http://127.0.0.1:${port}  (${file})`);
  });
}
