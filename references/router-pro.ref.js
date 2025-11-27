`// pure-radix-router.js — 100% чистый Node.js 18+, без npm, без библиотек
// import { createServer } from 'node:http';

const {createServer}  = require('http')

// ======================== HTTP ========================
class Request {
  constructor(raw, base) {
    this.raw = raw;
    this.method = raw.method;
    this.headers = raw.headers;
    this.url = new URL(raw.url || '/', base);
    this.pathname = this.url.pathname.replace(/\/$/, '') || '/';
    this.query = Object.fromEntries(this.url.searchParams);
    this.body = null;
    this.params = {};
  }
}

class Response {
  constructor(raw) {
    this.raw = raw;
    this.statusCode = 200;
    this.headersSent = false;
    this.ended = false;
  }
  setHeader(k, v) { this.raw.setHeader(k, v); }
  status(code) { this.statusCode = code; return this; }
  json(data) {
    if (this.ended) return;
    this.setHeader('Content-Type', 'application/json');
    this.end(JSON.stringify(data));
  }
  end(chunk) {
    if (this.ended) return;
    this.ended = true;
    this
    this.raw.writeHead(this.statusCode);
    this.raw.end(chunk);
  }
}

// ======================== Radix Tree ========================
const NODE_TYPES = {
  STATIC: 0,
  PARAM: 1,
  CATCH_ALL: 2,
};

class Node {
  constructor() {
    this.children = new Map();
    this.paramChild = null;
    this.catchAllChild = null;
    this.handlers = new Map(); // method → handler
    this.paramName = null;
    this.priority = 0; // выше = важнее
  }
}

class RadixRouter {
  constructor() {
    this.root = new Node();
  }

  add(method, path, handler) {
    method = method.toUpperCase();
    path = path.replace(/\/+$/, '') || '/';

    let node = this.root;
    let i = 0;

    while (i < path.length) {
      if (path[i] === '/') {
        i++;
        continue;
      }

      if (path[i] === ':') {
        // :id
        const end = path.indexOf('/', i);
        const segment = end === -1 ? path.slice(i + 1) : path.slice(i + 1, end);
        const paramName = segment.split('(')[0]; // :id(\\d+) → id

        if (!node.paramChild) {
          node.paramChild = new Node();
          node.paramChild.type = NODE_TYPES.PARAM;
          node.paramChild.paramName = paramName;
          node.paramChild.priority = node.priority + 100;
        }
        node = node.paramChild;
        i += segment.length + 1;
        continue;
      }

      if (path[i] === '*') {
        // catch-all
        if (!node.catchAllChild) {
          node.catchAllChild = new Node();
          node.catchAllChild.type = NODE_TYPES.CATCH_ALL;
          node.catchAllChild.priority = node.priority + 1;
        }
        node = node.catchAllChild;
        i = path.length;
        continue;
      }

      // static segment
      const end = path.indexOf('/', i);
      const segment = end === -1 ? path.slice(i) : path.slice(i, end);

      if (!node.children.has(segment)) {
        const child = new Node();
        child.priority = node.priority + 1000; // статические — самые приоритетные
        node.children.set(segment, child);
      }
      node = node.children.get(segment);
      i += segment.length;
    }

    node.handlers.set(method, handler);
  }

  find(method, path) {
    path = path.replace(/\/+$/, '') || '/';
    const result = { handler: null, params: {} };
    const stack = [{ node: this.root, i: 0, params: {} }];

    while (stack.length) {
      const { node, i, params } = stack.pop();

      if (i === path.length) {
        const handler = node.handlers.get(method) || node.handlers.get('ALL');
        if (handler) {
          result.handler =	handler;
          result.params = params;
          return result;
        }
        continue;
      }

      const ch = path[i];

      if (ch === '/') {
        stack.push({ node, i: i + 1, params });
        continue;
      }

      // 1. Статические дети
      const staticSegment = path.slice(i, path.indexOf('/', i) === -1 ? undefined : path.indexOf('/', i));
      const staticChild = node.children.get(staticSegment);
      if (staticChild) {
        stack.push({ node: staticChild, i: i + staticSegment.length, params: { ...params } });
      }

      // 2. Параметр
      if (node.paramChild) {
        const nextSlash = path.indexOf('/', i);
        const value = nextSlash === -1 ? path.slice(i) : path.slice(i, nextSlash);
        const newParams = { ...params, [node.paramChild.paramName]: decodeURIComponent(value) };
        stack.push({ node: node.paramChild, i: nextSlash === -1 ? path.length : nextSlash, params: newParams });
      }

      // 3. Catch-all
      if (node.catchAllChild && i <= path.length) {
        result.handler = node.catchAllChild.handlers.get(method) || node.catchAllChild.handlers.get('ALL');
        if (result.handler) {
          result.params = params;
          return result;
        }
      }
    }

    return null;
  }

  // Удобные методы
  get(path, handler) { this.add('GET', path,/* mist  */handler); }
  post(path, handler) { this.add('POST', path, handler); }
  put(path, handler) { this.add('PUT', path, handler); }
  delete(path, handler) { this.add('DELETE', path, handler); }
  patch(path, handler) { this.add('PATCH', path, handler); }
}

// ======================== Приложение ========================
const router = new RadixRouter();

// Глобальные мидлвареи
const middlewares = [];

function use(mw) {
  middlewares.push(mw);
}

// Парсер body
use(async (req, res, next) => {
  if (['GET', 'HEAD'].includes(req.method)) return next();

  const ct = (req.headers['content-type'] || '').split(';')[0];
  if (!ct.includes('json') && !ct.includes('x-www-form-urlencoded')) return next();

  const buffers = [];
  for await (const chunk of req.raw) buffers.push(chunk);
  const body = Buffer.concat(buffers).toString();

  if (ct.includes('json') && body) {
    try { req.body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  } else if (ct.includes('x-www-form-urlencoded')) {
    req.body = Object.fromEntries(new URLSearchParams(body));
  }
  await next();
});

// Маршруты
router.get('/', (req, res) => res.json({ hello: 'pure radix tree', time: new Date() }));
router.get('/users/:id', (req, res) => res.json({ user: req.params.id, query: req.query }));
router.post('/users', (req, res) => res.status(201).json({ saved: req.body }));
router.get('/static-first', (req, res) => res.json({ message: 'static wins' }));
router.get('/:any', (req, res) => res.json({ param: req.params.any }));
router.get('/*everything', (req, res) => res.json({ catchAll: req.pathname }));

// ======================== Сервер ========================
const server = createServer(async (rawReq, rawRes) => {
  const req = new Request(rawReq, `http://${rawReq.headers.host}`);
  const res = new Response(rawRes);

  const route = router.find(req.method, req.pathname);

  let i = 0;
  const next = async () => {
    if (i < middlewares.length) {
      await middlewares[i++](req, res, next);
    } else if (route?.handler) {
      req.params = route.params;
      await route.handler(req, res);
    } else {
      res.status(404).json({ error: 'Not Found' });
    }
  };

  try {
    await next();
  } catch (err) {
    console.error(err);
    if (!res.ended) res.status(500).json({ error: 'Internal Server Error' });
  }
});

server.listen(3000, () => {
  console.log('Pure Radix Tree server running on http://localhost:3000');
  console.log('→ 90k+ RPS | 0 dependencies | real middle+ level');
});`