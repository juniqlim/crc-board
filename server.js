#!/usr/bin/env node
import { createServer } from 'node:http';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { applyEdit } from './cards.js';
import { arrange, move } from './layout.js';
import { format, labelOf, parse } from './markdown.js';

const JS = 'text/javascript; charset=utf-8';
const HTML = 'text/html; charset=utf-8';
const assets = {
  '/': ['index.html', HTML],
  '/board.html': ['board.html', HTML],
  '/shell.js': ['shell.js', JS],
  '/cards.js': ['cards.js', JS],
  '/layout.js': ['layout.js', JS],
  '/markdown.js': ['markdown.js', JS],
  '/file-store.js': ['file-store.js', JS],
  '/zoom-sync.js': ['zoom-sync.js', JS],
};

function load(file) {
  try {
    const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
    return { cards: arrange(parse(text)), label: labelOf(text) };
  } catch (e) {
    throw new Error(`Cannot read ${file}: ${e.message}`);
  }
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function createApp(files) {
  const update = (change) => (file, body) => {
    const { cards, label } = load(file);
    const next = arrange(attempt(() => change(cards, body)));
    writeFileSync(file, format(next, label));
    return next;
  };
  const routes = {
    'GET /name': (file) => basename(file),
    'GET /cards': (file) => load(file).cards,
    'GET /text': (file) => {
      const { cards, label } = load(file);
      return format(cards, label);
    },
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
    const file = files[url.searchParams.get('board') ?? 0];
    if (!file) return send(404, { error: 'Board not found' });

    if (req.method === 'GET' && Object.hasOwn(assets, url.pathname)) {
      const [name, type] = assets[url.pathname];
      const text = readFileSync(new URL(name, import.meta.url), 'utf8');
      res.writeHead(200, { 'content-type': type });
      // 화면은 웹 배포와 같고, 시작할 때 열려 있는 파일만 다르다
      return res.end(url.pathname === '/' ? text.replace('<html', `<html data-server="${files.length}"`) : text);
    }
    const key = `${req.method} ${url.pathname}`;
    if (!Object.hasOwn(routes, key)) return send(404, { error: 'Not found' });

    let body;
    if (req.method === 'POST') {
      // 다른 사이트가 폼으로 보내는 요청을 막는다
      if (!req.headers['content-type']?.startsWith('application/json')) {
        return send(415, { error: 'Only application/json is accepted' });
      }
      try {
        body = await readJson(req);
      } catch {
        return send(400, { error: 'Invalid JSON' });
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
