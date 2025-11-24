class Router {
  constructor() {
    this.routes = {
      GET: new Map(),
      POST: new Map(),
      PUT: new Map(),
      DELETE: new Map(),
      PATCH: new Map()
    };
    this.middlewares = [];
    this.errorHandlers = new Map();
  }

  // Основной метод для обработки запросов
    async handleRequest(req, res) {

    try {
    // Добавляем полезные методы к response
        this._enhanceResponse(res);

        // Выполняем промежуточные обработчики
        await this._runMiddlewares(req, res);

        const method = req.method.toUpperCase();
        const url = new URL(req.url, `http://${req.headers.host}`);
        
        const pathname = url.pathname;

        // Ищем подходящий маршрут
        const route = this._findRoute(method, pathname);
        
        if (!route) {
            return this._sendError(res, 404, `Route ${method} ${pathname} not found`);
        }

        // Извлекаем параметры из URL
        const params = this._extractParams(route.pattern, pathname);
        req.params = params;
        req.query = Object.fromEntries(url.searchParams);

        // Выполняем обработчик маршрута
        await route.handler(req, res);
    } catch (error) {
        await this._handleError(error, req, res);
    }
    }

    // Методы для регистрации маршрутов
    get(pattern, handler) {
        this._addRoute('GET', pattern, handler);
    }

    post(pattern, handler) {
        this._addRoute('POST', pattern, handler);
    }

    put(pattern, handler) {
        this._addRoute('PUT', pattern, handler);
    }

    delete(pattern, handler) {
        this._addRoute('DELETE', pattern, handler);
    }

    patch(pattern, handler) {
        this._addRoute('PATCH', pattern, handler);
    }

  // Динамические маршруты с параметрами
  _addRoute(method, pattern, handler) {
    const routePattern = this._parsePattern(pattern);
    this.routes[method].set(routePattern.regex, {
      pattern: routePattern.original,
      handler,
      keys: routePattern.keys
    });
  }

  // Парсинг шаблонов с параметрами
  _parsePattern(pattern) {
    const keys = [];
    const regexPattern = pattern.replace(/:([^\/]+)/g, (_, key) => {
      keys.push(key);
      return '([^\/]+)';
    });
    
    return {
      original: pattern,
      regex: new RegExp(`^${regexPattern}$`),
      keys
    };
  }

    // Поиск подходящего маршрута
    _findRoute(method, pathname) {
        const methodRoutes = this.routes[method];
        
        for (const [regex, route] of methodRoutes) {
            
            if (regex.test(pathname)) {
                return route;
            }
        }
        return null;
    }

  // Извлечение параметров из URL
  _extractParams(routePattern, pathname) {
    const route = this.routes[Object.keys(this.routes).find(method => 
      this.routes[method].has(routePattern)
    )].get(routePattern);

    if (!route || !route.keys.length) return {};

    const match = routePattern.exec(pathname);
    if (!match) return {};

    const params = {};
    route.keys.forEach((key, index) => {
      params[key] = match[index + 1];
    });

    return params;
  }

  // Промежуточные обработчики
  use(handler) {
    if (typeof handler === 'function') {
      this.middlewares.push(handler);
    }
  }

  // Группировка маршрутов
  group(prefix, config) {
    const groupRouter = new Router();
    
    if (typeof config === 'function') {
      config(groupRouter);
    }

    // Копируем маршруты из группового роутера в основной с префиксом
    for (const method in this.routes) {
      for (const [regex, route] of groupRouter.routes[method]) {
        const prefixedPattern = prefix + route.pattern;
        this._addRoute(method, prefixedPattern, route.handler);
      }
    }

    // Добавляем middleware из группового роутера
    this.middlewares.push(...groupRouter.middlewares);
  }

  // Обработчики ошибок
  error(statusCode, handler) {
    this.errorHandlers.set(statusCode, handler);
  }

  // Запуск middleware
  async _runMiddlewares(req, res) {
    for (const middleware of this.middlewares) {
      await new Promise((resolve, reject) => {
        const next = (err) => {
          if (err) reject(err);
          else resolve();
        };
        
        const result = middleware(req, res, next);
        if (result && result.then) {
          result.then(resolve).catch(reject);
        }
      });
    }
  }

  // Обработка ошибок
  async _handleError(error, req, res) {
    const statusCode = error.statusCode || 500;
    const handler = this.errorHandlers.get(statusCode);
    
    if (handler) {
      await handler(error, req, res);
    } else {
      this._sendError(res, statusCode, error.message);
    }
  }

  // Улучшение объекта response
  _enhanceResponse(res) {
    res.json = (data, statusCode = 200) => {
      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };

    res.send = (data, statusCode = 200) => {
      if (typeof data === 'object') {
        return res.json(data, statusCode);
      }
      
      res.writeHead(statusCode, { 'Content-Type': 'text/plain' });
      res.end(data);
    };

    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
  }

  // Отправка ошибки
  _sendError(res, statusCode, message) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: true,
      status: statusCode,
      message: message
    }));
  }

  // Экспорт для использования с http.createServer
  getRequestHandler() {
    return this.handleRequest.bind(this);
  }
}

// Пример использования
module.exports = { Router };

// Демонстрация работы роутера
if (require.main === module) {
  const http = require('http');
  const router = new Router();

  // Middleware для логирования
  router.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  // Middleware для парсинга JSON тела запроса
  router.use(async (req, res, next) => {
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      const buffers = [];
      for await (const chunk of req) {
        buffers.push(chunk);
      }
      const data = Buffer.concat(buffers).toString();
      try {
        req.body = JSON.parse(data);
      } catch {
        req.body = {};
      }
    }
    next();
  });

  // Группа маршрутов для API
  router.group('/api/v1', (api) => {
    // GET маршруты
    api.get('/users', (req, res) => {
      res.json({ message: 'Get all users' });
    });

    api.get('/users/:id', (req, res) => {
      res.json({ 
        message: `Get user with id: ${req.params.id}`,
        query: req.query 
      });
    });

    // POST маршруты
    api.post('/users', (req, res) => {
      res.status(201).json({ 
        message: 'User created', 
        data: req.body 
      });
    });

    // PUT маршруты
    api.put('/users/:id', (req, res) => {
      res.json({ 
        message: `User ${req.params.id} updated`,
        data: req.body 
      });
    });

    // DELETE маршруты
    api.delete('/users/:id', (req, res) => {
      res.status(204).send();
    });
  });

  // Обработчик ошибок 404
  router.error(404, (error, req, res) => {
    res.status(404).json({
      error: 'Not Found',
      message: `Route ${req.method} ${req.url} not found`
    });
  });

    // Обработчик ошибок 500
    router.error(500, (error, req, res) => {
        res.status(500).json({
        error: 'Internal Server Error',
        message: error.message
        });
    });
    
    router.get('/foo', (req , res) => {
        console.log('hello world');
        res.end('hello');
    });

    // Создание сервера
    const server = http.createServer(router.getRequestHandler());

    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        console.log('Available routes:');
        console.log('GET  /api/v1/users');
        console.log('GET  /api/v1/users/:id');
        console.log('POST /api/v1/users');
        console.log('PUT  /api/v1/users/:id');
        console.log('DELETE /api/v1/users/:id');
    });
}