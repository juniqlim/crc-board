#!/usr/bin/env node
import { createServer } from 'node:http';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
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

const comparePage = (files) => `<!DOCTYPE html>
<html lang="ko">
<meta charset="utf-8">
<title>CRC</title>
<style>
  body { margin: 0; height: 100vh; display: flex; gap: 4px; background: #90a4ae; }
  iframe { flex: 1; min-width: 0; border: 0; background: #fff; }
</style>
${files.map((_, i) => `<iframe src="/?board=${i}" title="보드 ${i + 1}"></iframe>`).join('\n')}
</html>`;

export function createApp(files) {
  const update = (change) => (file, body) => {
    const cards = load(file);
    const next = arrange(attempt(() => change(cards, body)));
    writeFileSync(file, format(next));
    return next;
  };
  const routes = {
    'GET /name': (file) => basename(file),
    'GET /cards': load,
    'POST /cards': update(applyEdit),
    'POST /move': update(move),
    'POST /clear': update(() => []),
  };

  return createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };

    const url = new URL(req.url, 'http://localhost');
    const board = url.searchParams.get('board');
    const file = files[board ?? 0];
    if (!file) return send(404, { error: '없는 보드입니다' });

    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(board === null && files.length > 1 ? comparePage(files) : readFileSync(page, 'utf8').replace('<html', '<html data-server'));
    }
    const key = `${req.method} ${url.pathname}`;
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
      send(200, routes[key](file, body));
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

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const files = (args.length ? args : ['crc.md']).map((f) => resolve(f));
  let port = Number(process.env.PORT ?? 4747);
  const server = createApp(files);
  server.on('listening', () => console.log(`http://127.0.0.1:${port}  (${files.join(', ')})`));
  server.on('error', (e) => {
    if (e.code !== 'EADDRINUSE' || process.env.PORT) throw e;
    server.listen(++port, '127.0.0.1');
  });
  server.listen(port, '127.0.0.1');
}
