import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { applyEdit } from './cards.js';

const page = new URL('./index.html', import.meta.url);

function load(file) {
  if (!existsSync(file)) return [];
  const cards = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(cards)) throw new Error('최상위는 배열이어야 합니다');
  return cards;
}

export function createApp(file) {
  return createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(readFileSync(page));
    }
    if (req.url !== '/cards' || !['GET', 'POST'].includes(req.method)) {
      return send(404, { error: '없는 주소입니다' });
    }

    let edit;
    if (req.method === 'POST') {
      // 다른 사이트가 폼으로 보내는 요청을 막는다
      if (!req.headers['content-type']?.startsWith('application/json')) {
        return send(415, { error: 'application/json만 받습니다' });
      }
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        edit = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } catch {
        return send(400, { error: '잘못된 JSON입니다' });
      }
    }

    let cards;
    try {
      cards = load(file);
    } catch (e) {
      return send(500, { error: `crc.json을 읽을 수 없습니다: ${e.message}` });
    }
    if (req.method === 'GET') return send(200, cards);

    try {
      cards = applyEdit(cards, edit);
    } catch (e) {
      return send(400, { error: e.message });
    }
    try {
      writeFileSync(file, JSON.stringify(cards, null, 2) + '\n');
    } catch (e) {
      return send(500, { error: `저장할 수 없습니다: ${e.message}` });
    }
    send(200, cards);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = resolve(process.argv[2] ?? 'crc.json');
  const port = Number(process.env.PORT ?? 4747);
  createApp(file).listen(port, '127.0.0.1', () => {
    console.log(`http://127.0.0.1:${port}  (${file})`);
  });
}
