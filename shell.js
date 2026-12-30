import { fileStore, tempHandle } from './file-store.js';
import { parse } from './markdown.js';

// 보드마다 board.html을 iframe으로 띄운다. 파일 핸들은 보드가 닫혀도 살아 있도록 여기서 만든다
const sources = new Map(); // 보드 id → { request, temp }
const listeners = new Map();
let nextId = 0;

const serverSource = (i) => ({
  async request(path, data) {
    const res = await fetch(`${path}?board=${i}`, data && {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error);
    return body;
  },
});
const fileSource = (handle) => ({ request: fileStore(handle) });
const tempSource = (slot) => {
  const temp = tempHandle(localStorage, slot);
  return { request: fileStore(temp), temp };
};

const openSlots = new Set();
function newTemp() {
  let slot = 0;
  while (openSlots.has(slot)) slot++;
  openSlots.add(slot);
  return tempSource(slot);
}

const types = [{ description: 'CRC cards', accept: { 'text/markdown': ['.md'] } }];

async function open() {
  if (window.showOpenFilePicker) return (await showOpenFilePicker({ multiple: true, types })).map(fileSource);

  // 파일에 직접 쓸 수 없는 브라우저에서는 내용을 새 임시 보드로 복사한다
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.md', multiple: true });
  const files = await new Promise((resolve) => {
    input.onchange = () => resolve([...input.files]);
    input.click();
  });
  const texts = await Promise.all(files.map((f) => f.text()));
  texts.forEach(parse); // 하나라도 형식이 틀리면 아무것도 열지 않는다
  return Promise.all(texts.map(async (text) => {
    const source = newTemp();
    const out = await source.temp.createWritable();
    await out.write(text);
    return source;
  }));
}

// 저장할 곳을 먼저 고르고, 내용을 받아 쓰는 함수를 돌려준다
async function chooseSave(suggestedName) {
  if (window.showSaveFilePicker) {
    const handle = await showSaveFilePicker({ suggestedName, types });
    return async (text) => {
      const out = await handle.createWritable();
      await out.write(text);
      await out.close();
      return fileSource(handle);
    };
  }
  return async (text) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
    link.download = suggestedName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    return null;
  };
}

const frameOf = (id) => document.querySelector(`iframe[data-id="${id}"]`);
const notify = () => listeners.forEach((listener) => listener(sources.size));

function add(source, afterId) {
  const id = nextId++;
  sources.set(id, source);
  const frame = document.createElement('iframe');
  frame.dataset.id = id;
  frame.title = `Board ${id + 1}`;
  frame.src = `board.html#${id}`;
  const after = frameOf(afterId);
  if (after) after.after(makeDivider(), frame);
  else document.body.append(frame);
  resetWidths();
  notify();
  return id;
}

function close(id) {
  const frame = frameOf(id);
  (frame.previousElementSibling?.matches('.divider') ? frame.previousElementSibling : frame.nextElementSibling).remove();
  sources.delete(id);
  listeners.delete(id);
  notify();
  frame.remove();
}

function onCount(id, listener) {
  listeners.set(id, listener);
  listener(sources.size);
}

const frames = () => [...document.querySelectorAll('iframe')];
const resetWidths = () => frames().forEach((f) => { f.style.flexGrow = 1; });

// 경계선을 끌면 양옆 보드의 폭이 바뀌고, 두 번 누르면 모두 같아진다
function makeDivider() {
  const el = document.createElement('div');
  let from = null;
  el.className = 'divider';
  el.title = 'Drag to resize, double-click to reset';
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const widths = frames().map((f) => f.offsetWidth);
    frames().forEach((f, i) => { f.style.flexGrow = widths[i]; });
    from = { x: e.clientX, left: el.previousElementSibling.offsetWidth, right: el.nextElementSibling.offsetWidth };
    el.setPointerCapture(e.pointerId);
    document.body.classList.add('resizing');
  });
  el.addEventListener('pointermove', (e) => {
    if (!from) return;
    const min = 150;
    const dx = Math.max(min - from.left, Math.min(from.right - min, e.clientX - from.x));
    el.previousElementSibling.style.flexGrow = from.left + dx;
    el.nextElementSibling.style.flexGrow = from.right - dx;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    el.addEventListener(type, () => {
      from = null;
      document.body.classList.remove('resizing');
    });
  }
  el.addEventListener('dblclick', resetWidths);
  return el;
}

window.shell = { sources, open, chooseSave, newTemp, add, close, onCount };

const count = Number(document.documentElement.dataset.server ?? 0);
let last;
for (let i = 0; i < count; i++) last = add(serverSource(i), last);
if (!count) {
  last = add(newTemp());
  // 지난번에 분할해 두고 내보내지 않은 임시 보드도 되살린다
  const saved = Object.keys(localStorage).filter((k) => localStorage.getItem(k)).map((k) => Number(k.match(/^board-(\d+)$/)?.[1])).filter(Boolean).sort((a, b) => a - b);
  for (const slot of saved) {
    openSlots.add(slot);
    last = add(tempSource(slot), last);
  }
}
